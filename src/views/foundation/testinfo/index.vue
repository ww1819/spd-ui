<template>
    <div class="app-container list-page">
      <div class="query-container" v-show="showSearch">
        <div class="form-fields-container list-query-panel">
          <el-form :model="queryParams" ref="queryForm" size="small" :inline="true" class="query-form">
            <more-search-bar
              ref="moreSearchBar"
              v-model="moreSearchTypes"
              :options="moreSearchOptions"
              :storage-key="moreSearchStorageKey"
              :default-types="builtInMoreSearchDefaults"
              :auto-load="false"
              @change="onMoreSearchTypesChange"
              @search="handleQuery"
              @reset="resetQuery"
            >
              <div
                v-for="t in moreSearchTypes"
                :key="t"
                class="more-search-dynamic-field"
                :class="moreSearchFieldClass(t)"
              >
                <template v-if="t === 'supplier'">
                  <div class="query-select-wrapper more-search-select-wrap">
                    <SelectSupplier v-model="queryParams.supplierId"/>
                  </div>
                </template>
                <template v-else-if="t === 'dateRange'">
                  <el-date-picker
                    v-model="queryParams.beginDate"
                    type="date"
                    value-format="yyyy-MM-dd"
                    placeholder="起始日期"
                    clearable
                    class="query-date-picker"
                  />
                  <span class="query-date-sep">至</span>
                  <el-date-picker
                    v-model="queryParams.endDate"
                    type="date"
                    value-format="yyyy-MM-dd"
                    placeholder="截止日期"
                    clearable
                    class="query-date-picker"
                  />
                </template>
                <el-select
                  v-else-if="t === 'isGz'"
                  v-model="queryParams.isGz"
                  placeholder="是否高值"
                  class="more-search-short-select"
                  clearable
                >
                  <el-option
                    v-for="dict in dict.type.is_yes_no"
                    :key="dict.value"
                    :label="dict.label"
                    :value="dict.value"
                  />
                </el-select>
                <el-input
                  v-else
                  v-model="queryParams[t]"
                  :placeholder="moreSearchPlaceholderFor(t)"
                  clearable
                  class="more-search-input more-search-input--dynamic"
                  @keyup.enter.native="handleQuery"
                />
              </div>
            </more-search-bar>
          </el-form>
        </div>
      </div>
      <el-row :gutter="0" class="mb8 list-toolbar">
        <div class="list-toolbar-left">
          <el-button
            type="primary" size="small"
            class="spd-btn spd-btn--primary"
            @click="handleAdd"
            v-hasPermi="['foundation:material:add']"
          >新增</el-button>
          <el-button
            size="small"
            class="spd-btn spd-btn--secondary"
            :disabled="single"
            @click="handleUpdate"
            v-hasPermi="['foundation:material:edit']"
          >修改</el-button>
          <el-button
            size="small"
            class="spd-btn spd-btn--secondary"
            :disabled="single"
            @click="handleDelete"
            v-hasPermi="['foundation:material:remove']"
          >删除</el-button>
          <el-button
            size="small"
            class="spd-btn spd-btn--secondary"
            @click="handleExport"
            v-hasPermi="['foundation:material:export']"
          >导出</el-button>
          <el-button
            size="small"
            class="spd-btn spd-btn--secondary"
            @click="handleImport"
            v-hasPermi="['foundation:material:import']"
          >导入</el-button>
        </div>
        <div class="list-toolbar-right">
          <right-toolbar :showSearch.sync="showSearch" @queryTable="getList"></right-toolbar>
        </div>
      </el-row>

      <el-table v-loading="loading" :data="materialList" @selection-change="handleSelectionChange" stripe>
        <el-table-column type="selection" width="55" align="center" />
        <el-table-column label="编号" align="center" prop="id" width="50"/>
        <el-table-column label="产品编码" align="center" prop="code" width="80"/>
        <el-table-column label="产品名称" align="center" prop="name" width="180"/>
        <el-table-column label="供应商" align="center" prop="supplier.name" width="180"/>
        <el-table-column label="规格" align="center" prop="speci" />
        <el-table-column label="型号" align="center" prop="model" />
        <el-table-column label="价格" align="center" prop="price" />
        <el-table-column label="单位" align="center" prop="fdUnit.unitName" />
        <el-table-column label="是否高值" align="center" prop="isGz">
          <template slot-scope="scope">
            <dict-tag :options="dict.type.is_yes_no" :value="scope.row.isGz"/>
          </template>
        </el-table-column>
        <el-table-column label="创建日期" align="center" prop="createTime" width="180">
          <template slot-scope="scope">
            <span>{{ parseTime(scope.row.createTime, '{y}-{m}-{d}') }}</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" align="center" class-name="small-padding fixed-width">
          <template slot-scope="scope">
            <el-button
              size="small"
              type="text"
              @click="handleUpdate(scope.row)"
              v-hasPermi="['foundation:material:edit']"
            >修改</el-button>
            <el-button
              size="small"
              type="text"
              @click="handleDelete(scope.row)"
              v-hasPermi="['foundation:material:remove']"
            >删除</el-button>
          </template>
        </el-table-column>
      </el-table>
      <pagination
        v-show="total>0"
        :total="total"
        :page.sync="queryParams.pageNum"
        :limit.sync="queryParams.pageSize"
        @pagination="getList"
      />

      <!-- 添加或修改耗材产品对话框 -->
      <TestinfoEditDialog
      v-if="editDialogMounted"
      v-show="open"
    />
      <TestinfoUploadDialog v-if="upload.open" />
    </div>
  </template>

  <script>
  import { listMaterial, getMaterial, delMaterial, addMaterial, updateMaterial } from "@/api/foundation/material";
  import SelectSupplier from '@/components/SelectModel/SelectSupplier';
  import { pinyin } from 'pinyin-pro'
  import { getToken } from "@/utils/auth";

  export default {
    name: "Material",
    dicts: ['is_use_status', 'is_yes_no','way_status','material_level_status', 'register_level_status','risk_level_status','firstaid_level_status','doctor_level_status'],
    components: {
      SelectSupplier,
      TestinfoEditDialog: () => import('./components/TestinfoEditDialog'),
      TestinfoUploadDialog: () => import('./components/TestinfoUploadDialog')
    },
    computed: {
      moreSearchStorageKey() {
        return "spd.foundation.testinfo.moreSearchTypes";
      },
      builtInMoreSearchDefaults() {
        return ["name", "supplier", "dateRange", "isGz"];
      }
    },
    data() {
      return {
        // 遮罩层
        loading: true,
        // 选中数组
        ids: [],
        isDisabled: false,
        // 非单个禁用
        single: true,
        // 非多个禁用
        multiple: true,
        // 显示搜索条件
        showSearch: true,
        moreSearchTypes: [],
        moreSearchOptions: [
          { value: "name", label: "产品名称" },
          { value: "supplier", label: "供应商" },
          { value: "dateRange", label: "创建日期" },
          { value: "isGz", label: "是否高值" }
        ],
        // 总条数
        total: 0,
        // 耗材产品表格数据
        materialList: [],
        // 弹出层标题
        title: "",
        // 是否显示弹出层
        open: false,
        // 方案 A：首次打开后保持挂载
        editDialogMounted: false,
        // 查询参数
        queryParams: {
          pageNum: 1,
          pageSize: 10,
          code: undefined,
          name: undefined,
          supplierId: undefined,
          speci: undefined,
          model: undefined,
          price: undefined,
          isGz: undefined,
          beginDate: undefined,
          endDate: undefined,
        },
        // 表单参数
        form: {},
        // 表单校验
        rules: {
          code: [
            { required: true, message: "产品编码不能为空", trigger: "blur" }
          ],
          name: [
            { required: true, message: "产品名称不能为空", trigger: "blur" }
          ],
          supplierId: [
            { required: true, message: "供应商不能为空", trigger: "blur" }
          ],
          speci: [
            { required: true, message: "规格不能为空", trigger: "blur" }
          ],
          model: [
            { required: true, message: "型号不能为空", trigger: "blur" }
          ],
          price: [
            { required: true, message: "价格不能为空", trigger: "blur" }
          ],
          referredName: [
            { required: true, message: "名称简码不能为空", trigger: "blur" }
          ],
          factoryId: [
            { required: true, message: "生产厂家不能为空", trigger: "blur" }
          ],
          storeroomId: [
            { required: true, message: "库房分类不能为空", trigger: "blur" }
          ],
          financeCategoryId: [
            { required: true, message: "财务分类不能为空", trigger: "blur" }
          ],
          unitId: [
            { required: true, message: "单位不能为空", trigger: "blur" }
          ],
        },
        // 用户导入参数
        upload: {
          // 是否显示弹出层（用户导入）
          open: false,
          // 弹出层标题（用户导入）
          title: "",
          // 是否禁用上传
          isUploading: false,
          // 是否更新已经存在的用户数据
          updateSupport: 0,
          // 设置上传的请求头部
          headers: { Authorization: "Bearer " + getToken() },
          // 上传的地址
          url: process.env.VUE_APP_BASE_API + "/foundation/material/importData"
        }
      };
    },
    created() {
    this.$nextTick(() => {
      this.prefetchEditDialog();
    });
      this.moreSearchTypes = this.loadMoreSearchDefaults();
      this.onMoreSearchTypesChange();
      this.getList();
    },
    methods: {
    /** 预热异步组件并隐藏挂载，首开只切 v-show */
    prefetchEditDialog() {
      const run = () => {
        import('./components/TestinfoEditDialog').catch(() => {});
        if (!this.editDialogMounted) {
          this.editDialogMounted = true;
        }
      };
      if (typeof requestIdleCallback === 'function') {
        requestIdleCallback(() => run(), { timeout: 1500 });
      } else {
        setTimeout(run, 300);
      }
    },
    /** 打开编辑弹窗：先保证挂载，再用 open 显示（方案 A） */
    showEditDialog() {
      if (!this.editDialogMounted) {
        this.editDialogMounted = true;
        this.$nextTick(() => {
          requestAnimationFrame(() => {
            this.open = true;
          });
        });
        return;
      }
      this.open = true;
    },

      moreSearchPlaceholderFor(t) {
        const map = { name: "产品名称" };
        return map[t] || "请输入";
      },
      moreSearchFieldClass(t) {
        if (t === "dateRange") return "more-search-field--date";
        if (t === "isGz") return "more-search-field--short";
        if (t === "supplier") return "more-search-field--select";
        return "more-search-field--text";
      },
      loadMoreSearchDefaults() {
        const bar = this.$refs.moreSearchBar;
        if (bar && typeof bar.loadDefaults === "function") {
          return bar.loadDefaults();
        }
        const fallback = this.builtInMoreSearchDefaults.slice();
        try {
          const raw = localStorage.getItem(this.moreSearchStorageKey);
          if (!raw) return fallback;
          const parsed = JSON.parse(raw);
          if (!Array.isArray(parsed)) return fallback;
          const allow = new Set(this.moreSearchOptions.map(o => o.value));
          const cleaned = parsed.filter(v => allow.has(v));
          return cleaned.length ? cleaned : fallback;
        } catch (e) {
          return fallback;
        }
      },
      applyMoreSearchToQueryParams(target) {
        const set = new Set(this.moreSearchTypes || []);
        if (!set.has("name")) target.name = undefined;
        if (!set.has("supplier")) target.supplierId = undefined;
        if (!set.has("isGz")) target.isGz = undefined;
        if (!set.has("dateRange")) {
          target.beginDate = undefined;
          target.endDate = undefined;
        }
      },
      onMoreSearchTypesChange() {
        this.applyMoreSearchToQueryParams(this.queryParams);
      },
      /** 查询耗材产品列表 */
      getList() {
        this.loading = true;
        const params = { ...this.queryParams };
        this.applyMoreSearchToQueryParams(params);
        listMaterial(params).then(response => {
          this.materialList = response.rows;
          this.total = response.total;
          this.loading = false;
        });
      },
      // 取消按钮
      cancel() {
      this.open = false;
      this.$nextTick(() => {
        requestAnimationFrame(() => {
          this.reset();
        });
      });
    },
      // 表单重置
      reset() {
        this.form = {
          id: null,
          code: null,
          name: null,
          supplierId: null,
          speci: null,
          model: null,
          price: null,
          createBy: null,
          createTime: null,
          updateBy: null,
          updateTime: null,
          isGz: null,
          beginDate: null,
          endDate: null
        };
        this.resetForm("form");
      },
      nameChange(val){
        const pinYinCode = pinyin(val, {
          pattern: 'first',
          toneType: 'none',
          type: 'array',
        }).join('').toUpperCase();

        this.form.referredName = pinYinCode;
      },
      /** 搜索按钮操作 */
      handleQuery() {
        this.queryParams.pageNum = 1;
        this.getList();
      },
      /** 重置按钮操作 */
      resetQuery() {
        this.resetForm("queryForm");
        this.moreSearchTypes = this.loadMoreSearchDefaults();
        this.queryParams.name = undefined;
        this.queryParams.supplierId = undefined;
        this.queryParams.isGz = undefined;
        this.queryParams.beginDate = null;
        this.queryParams.endDate = null;
        this.onMoreSearchTypesChange();
        this.handleQuery();
      },
      /** 导入按钮操作 */
      handleImport() {
        this.upload.title = "耗材导入";
        this.upload.open = true;
      },
      /** 下载模板操作 */
      importTemplate() {
        this.download('foundation/material/importTemplate', {
        }, `fdmaterial_template_${new Date().getTime()}.xlsx`)
      },
      // 文件上传中处理
      handleFileUploadProgress(event, file, fileList) {
        this.upload.isUploading = true;
      },
      // 文件上传成功处理
      handleFileSuccess(response, file, fileList) {
        this.upload.open = false;
        this.upload.isUploading = false;
        this.$refs.upload.clearFiles();
        this.$alert("<div style='overflow: auto;overflow-x: hidden;max-height: 70vh;padding: 10px 20px 0;'>" + response.msg + "</div>", "导入结果", { dangerouslyUseHTMLString: true });
        this.getList();
      },
      // 提交上传文件
      submitFileForm() {
        this.$refs.upload.submit();
      },
      // 多选框选中数据
      handleSelectionChange(selection) {
        this.ids = selection.map(item => item.id)
        this.single = selection.length!==1
        this.multiple = !selection.length
      },
      /** 新增按钮操作 */
      handleAdd() {
        this.reset();
        this.showEditDialog();
        this.isDisabled = false;
        this.title = "添加耗材产品";
        this.form.isGz = '2';
        this.form.isUse = '2';
      },
      /** 修改按钮操作 */
      handleUpdate(row) {
        this.reset();
        const id = row.id || this.ids
        getMaterial(id).then(response => {
          this.form = response.data;
          this.showEditDialog();
          this.isDisabled = true;
          this.title = "修改耗材产品";
        });
      },
      /** 提交按钮 */
      submitForm() {
        this.$refs["form"].validate(valid => {
          if (valid) {
            if (this.form.id != null) {
              updateMaterial(this.form).then(response => {
                this.$modal.msgSuccess("修改成功");
                this.open = false;
                this.getList();
              });
            } else {
              addMaterial(this.form).then(response => {
                this.$modal.msgSuccess("新增成功");
                this.open = false;
                this.getList();
              });
            }
          }
        });
      },
      /** 删除按钮操作 */
      handleDelete(row) {
        const ids = row.id || this.ids;
        this.$modal.confirm('是否确认删除耗材产品编号为"' + ids + '"的数据项？').then(function() {
          return delMaterial(ids);
        }).then(() => {
          this.getList();
          this.$modal.msgSuccess("删除成功");
        }).catch(() => {});
      },
      /** 导出按钮操作 */
      handleExport() {
        const params = { ...this.queryParams };
        this.applyMoreSearchToQueryParams(params);
        this.download('foundation/material/export', params, `material_${new Date().getTime()}.xlsx`)
      }
    }
  };
  </script>
