<template>
  <div class="app-container list-page price-adjust-page" :class="{ 'is-modal-open': open }">
    <div class="form-fields-container list-query-panel" v-show="showSearch">
      <el-form :model="queryParams" ref="queryForm" size="small" :inline="true" class="query-form">
        <el-row :gutter="16" class="query-row-first">
          <el-col :span="24" class="query-row-first-inner">
            <el-input
              v-model="queryParams.billNo"
              placeholder="单号"
              clearable
              class="apply-query-input apply-query-field"
              @keyup.enter.native="handleQuery"
            />
            <el-select
              v-model="queryParams.adjustType"
              placeholder="调价类型"
              clearable
              class="apply-query-field"
            >
              <el-option
                v-for="item in adjustTypeOptions"
                :key="item.value"
                :label="item.label"
                :value="item.value"
              />
            </el-select>
            <el-input
              v-model="queryParams.createByName"
              placeholder="制单人"
              clearable
              class="apply-query-input apply-query-field"
              @keyup.enter.native="handleQuery"
            />
            <div class="query-actions">
              <el-button type="primary" size="small" icon="el-icon-search" class="spd-btn spd-btn--primary" @click="handleQuery">搜索</el-button>
              <el-button size="small" icon="el-icon-refresh" class="spd-btn spd-btn--secondary" @click="resetQuery">重置</el-button>
            </div>
          </el-col>
        </el-row>

        <el-row :gutter="16" class="query-row-second">
          <el-col :span="24" class="query-row-second-inner">
            <el-form-item class="query-date-range-form-item query-item-inline">
              <el-radio-group v-model="queryParams.dateQueryType" size="small" class="apply-date-type-group">
                <el-radio-button label="bill">制单日期</el-radio-button>
                <el-radio-button label="audit">审核日期</el-radio-button>
              </el-radio-group>
              <el-date-picker
                v-model="queryParams.beginDate"
                type="date"
                value-format="yyyy-MM-dd"
                placeholder="起始日期"
                clearable
                class="query-date-picker apply-query-date"
              />
              <span class="query-date-sep">至</span>
              <el-date-picker
                v-model="queryParams.endDate"
                type="date"
                value-format="yyyy-MM-dd"
                placeholder="截止日期"
                clearable
                class="query-date-picker apply-query-date"
              />
            </el-form-item>
            <el-form-item prop="billStatus" class="query-item-inline query-item-status">
              <el-select v-model="queryParams.billStatus" placeholder="单据状态" clearable class="apply-query-field">
                <el-option
                  v-for="item in billStatusOptions"
                  :key="item.value"
                  :label="item.label"
                  :value="item.value"
                />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>
    </div>

    <el-row :gutter="0" class="mb8 list-toolbar">
      <div class="list-toolbar-left">
        <el-button
          type="primary"
          size="small"
          icon="el-icon-plus"
          class="spd-btn spd-btn--primary"
          @click="handleAdd"
        >新增</el-button>
        <el-button
          type="primary"
          size="small"
          icon="el-icon-upload2"
          class="spd-btn spd-btn--primary"
          :disabled="multiple"
          @click="handleBatchSubmit"
        >提交</el-button>
        <el-button
          type="warning"
          size="small"
          icon="el-icon-download"
          class="spd-btn"
          @click="handleExport"
        >导出</el-button>
      </div>
      <div class="list-toolbar-right">
        <right-toolbar :showSearch.sync="showSearch" @queryTable="getList"></right-toolbar>
      </div>
    </el-row>

    <div class="apply-table-panel" ref="tablePanel">
      <el-table
        ref="applyMainTable"
        v-loading="loading"
        :data="dataList"
        class="table-compact apply-main-table"
        row-key="id"
        :height="mainTableHeight"
        border
        stripe
        @selection-change="handleSelectionChange"
      >
        <el-table-column type="selection" width="55" align="center" class-name="apply-select-col" />
        <el-table-column label="序号" align="center" prop="index" width="60" show-overflow-tooltip resizable />
        <el-table-column label="单号" align="center" prop="billNo" min-width="160" show-overflow-tooltip resizable sortable>
          <template slot-scope="scope">
            <el-button type="text" @click="handleView(scope.row)">
              <span>{{ scope.row.billNo || '--' }}</span>
            </el-button>
          </template>
        </el-table-column>
        <el-table-column label="调价类型" align="center" prop="adjustTypeName" min-width="120" show-overflow-tooltip resizable />
        <el-table-column label="制单人" align="center" prop="createByName" min-width="100" show-overflow-tooltip resizable />
        <el-table-column label="制单日期" align="center" prop="billDate" min-width="170" show-overflow-tooltip resizable sortable>
          <template slot-scope="scope">
            <span>{{ scope.row.billDate || '--' }}</span>
          </template>
        </el-table-column>
        <el-table-column label="状态" align="center" prop="billStatus" min-width="100" show-overflow-tooltip resizable>
          <template slot-scope="scope">
            <el-tag :type="billStatusTagType(scope.row.billStatus)" size="small">
              {{ billStatusLabel(scope.row.billStatus) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="审核人" align="center" prop="auditByName" min-width="100" show-overflow-tooltip resizable />
        <el-table-column label="审核日期" align="center" prop="auditDate" min-width="170" show-overflow-tooltip resizable sortable>
          <template slot-scope="scope">
            <span>{{ scope.row.auditDate || '--' }}</span>
          </template>
        </el-table-column>
        <el-table-column label="打印人" align="center" prop="printByName" min-width="100" show-overflow-tooltip resizable>
          <template slot-scope="scope">
            <span>{{ scope.row.printByName || '--' }}</span>
          </template>
        </el-table-column>
        <el-table-column label="打印日期" align="center" prop="printDate" min-width="170" show-overflow-tooltip resizable>
          <template slot-scope="scope">
            <span>{{ scope.row.printDate || '--' }}</span>
          </template>
        </el-table-column>
        <el-table-column label="备注" align="center" prop="remark" min-width="160" show-overflow-tooltip resizable>
          <template slot-scope="scope">
            <span>{{ scope.row.remark || '--' }}</span>
          </template>
        </el-table-column>
        <el-table-column
          label="操作"
          align="center"
          header-align="center"
          class-name="apply-action-col small-padding fixed-width"
          width="140"
          fixed="right"
        >
          <template slot-scope="scope">
            <span style="white-space: nowrap; display: inline-block;">
              <el-button
                size="small"
                type="text"
                icon="el-icon-view"
                style="padding: 0 5px; margin: 0;"
                @click="handleView(scope.row)"
              >查看</el-button>
              <el-button
                v-if="isEditableStatus(scope.row.billStatus)"
                size="small"
                type="text"
                icon="el-icon-edit"
                style="padding: 0 5px; margin: 0;"
                @click="handleUpdate(scope.row)"
              >修改</el-button>
              <el-button
                v-if="isAuditedStatus(scope.row.billStatus)"
                size="small"
                type="text"
                icon="el-icon-printer"
                style="padding: 0 5px; margin: 0;"
                @click="handlePrint(scope.row)"
              >打印</el-button>
            </span>
          </template>
        </el-table-column>
      </el-table>

      <div
        class="apply-pagination-wrap apply-pager-bar"
        ref="paginationWrap"
        style="padding: 8px 14px; margin: 0; box-sizing: border-box;"
      >
        <div class="pagination-summary" />
        <pagination
          :total="total"
          :page.sync="queryParams.pageNum"
          :limit.sync="queryParams.pageSize"
          :pager-count="7"
          @pagination="getList"
        />
      </div>
    </div>

    <!-- 新增/编辑调价弹窗（布局对齐到货验收 apply-modal） -->
    <!-- 方案 A：常驻挂载 + v-show -->
    <PriceAdjustEditDialog
      v-if="editDialogMounted"
      v-show="open"
    />
  </div>
</template>

<script>
import {
  listPriceAdjust,
  getPriceAdjust,
  addPriceAdjust,
  updatePriceAdjust,
  submitPriceAdjust
} from '@/api/caigou/priceAdjust';

export default {
  name: "PriceAdjust",
  components: {
    PriceAdjustEditDialog: () => import('./components/PriceAdjustEditDialog')
  },
  data() {
    return {
      loading: false,
      saving: false,
      showSearch: true,
      mainTableHeight: 400,
      total: 0,
      dataList: [],
      ids: [],
      selectedRows: [],
      single: true,
      multiple: true,
      open: false,
      // 方案 A：首次打开后保持挂载
      editDialogMounted: false,
      title: "",
      formReadonly: false,
      dialogMaterialShow: false,
      detailList: [],
      detailSelection: [],
      adjustTypeOptions: [
        { label: "档案调价", value: "archive" },
        { label: "仓库调价", value: "warehouse" },
        { label: "科室调价", value: "department" }
      ],
      // 0未提交 → 提交后1未审核 → 审核后2已审核
      billStatusOptions: [
        { label: "未提交", value: "0" },
        { label: "未审核", value: "1" },
        { label: "已审核", value: "2" }
      ],
      form: {
        id: null,
        billNo: "",
        adjustType: "archive",
        supplierId: null,
        billDate: null,
        createByName: "",
        contactName: "",
        contactPhone: "",
        auditByName: "",
        auditDate: null,
        adjustReason: "",
        remark: ""
      },
      queryParams: {
        pageNum: 1,
        pageSize: 10,
        billNo: null,
        adjustType: null,
        createByName: null,
        billStatus: null,
        dateQueryType: "bill",
        beginDate: this.getStatDate(),
        endDate: this.getEndDate()
      }
    };
  },
  computed: {
    detailTableHeight() {
      return "max(240px, calc(100vh - 360px))";
    },
    excludeMaterialIds() {
      return (this.detailList || [])
        .map((d) => d.materialId)
        .filter((id) => id != null && id !== "");
    }
  },
  mounted() {
    // A2：与到货验收一致，先露页面壳再拉列表
    this.$nextTick(() => {
      this.updateMainTableHeight();
      requestAnimationFrame(() => {
        this.getList();
          this.prefetchEditDialog();
      });
    });
    window.addEventListener("resize", this.onWindowResize);
  },
  beforeDestroy() {
    window.removeEventListener("resize", this.onWindowResize);
  },
  watch: {
    showSearch() {
      this.$nextTick(() => this.updateMainTableHeight());
    },
    total() {
      this.$nextTick(() => this.updateMainTableHeight());
    },
    open(val) {
      if (!val) {
        this.$nextTick(() => this.updateMainTableHeight());
      }
    }
  },
  methods: {
    /** 预热异步组件并隐藏挂载，首开只切 v-show */
    prefetchEditDialog() {
      const run = () => {
        import('./components/PriceAdjustEditDialog').catch(() => {});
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

    billStatusLabel(status) {
      const hit = (this.billStatusOptions || []).find((item) => String(item.value) === String(status));
      return (hit && hit.label) || "--";
    },
    billStatusTagType(status) {
      const s = String(status == null ? "" : status);
      if (s === "2") return "success";
      if (s === "1") return "warning";
      if (s === "0") return "info";
      return "info";
    },
    isEditableStatus(status) {
      const s = String(status == null ? "" : status);
      return s === "0" || s === "1";
    },
    isAuditedStatus(status) {
      return String(status == null ? "" : status) === "2";
    },
    handleSelectionChange(selection) {
      this.selectedRows = selection || [];
      this.ids = this.selectedRows.map((r) => r.id).filter((id) => id != null);
      this.single = this.ids.length !== 1;
      this.multiple = !this.ids.length;
    },
    getStatDate() {
      const d = new Date();
      d.setDate(d.getDate() - 5);
      return this.formatDate(d);
    },
    getEndDate() {
      return this.formatDate(new Date());
    },
    formatDate(d) {
      const pad = (n) => (n < 10 ? "0" + n : "" + n);
      return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
    },
    onWindowResize() {
      this.updateMainTableHeight();
    },
    updateMainTableHeight() {
      const panel = this.$refs.tablePanel;
      const pagWrap = this.$refs.paginationWrap;
      if (!panel || !panel.getBoundingClientRect) return;
      const panelH = panel.clientHeight || panel.getBoundingClientRect().height;
      if (!panelH) return;
      // 与到货验收一致：勿再 +8，按翻页真实高度铺满，滑动条贴底栏
      const pagH = Math.max((pagWrap && (pagWrap.offsetHeight || pagWrap.getBoundingClientRect().height)) || 0, 44);
      const height = Math.max(200, Math.floor(panelH - pagH));
      if (Math.abs(this.mainTableHeight - height) >= 2) {
        this.mainTableHeight = height;
      }
      this.$nextTick(() => {
        const table = this.$refs.applyMainTable;
        if (table && table.doLayout) table.doLayout();
      });
    },
    getList() {
      this.loading = true;
      listPriceAdjust(this.queryParams)
        .then((res) => {
          const rows = (res && res.rows) || [];
          this.dataList = rows.map((r, idx) => ({
            ...r,
            index: (this.queryParams.pageNum - 1) * this.queryParams.pageSize + idx + 1
          }));
          this.total = (res && res.total) || 0;
        })
        .finally(() => {
          this.loading = false;
          this.$nextTick(() => this.updateMainTableHeight());
        });
    },
    handleQuery() {
      this.queryParams.pageNum = 1;
      this.getList();
    },
    resetQuery() {
      this.queryParams = {
        pageNum: 1,
        pageSize: 10,
        billNo: null,
        adjustType: null,
        createByName: null,
        billStatus: null,
        dateQueryType: "bill",
        beginDate: this.getStatDate(),
        endDate: this.getEndDate()
      };
      this.getList();
    },
    handleAdd() {
      this.resetForm();
      this.formReadonly = false;
      this.title = "添加调价";
      this.showEditDialog();
    },
    handleView(row) {
      if (!row || row.id == null) return;
      getPriceAdjust(row.id).then((res) => {
        const data = (res && res.data) || res || {};
        this.openEditForm(data, true);
      });
    },
    handleUpdate(row) {
      if (!row || row.id == null) return;
      if (!this.isEditableStatus(row.billStatus)) {
        this.$modal.msgWarning("已审核的单据不可修改");
        return;
      }
      getPriceAdjust(row.id).then((res) => {
        const data = (res && res.data) || res || {};
        this.openEditForm(data, false);
      });
    },
    openEditForm(data, readonly) {
      const nick =
        data.createByName ||
        (this.$store.getters.nickName) ||
        (this.$store.state.user && this.$store.state.user.nickName) ||
        "";
      this.formReadonly = !!readonly;
      this.form = {
        id: data.id || null,
        billNo: data.billNo || "",
        adjustType: data.adjustType || "archive",
        supplierId: data.supplierId || null,
        billDate: data.billDate || this.getEndDate(),
        createByName: nick,
        contactName: data.contactName || "",
        contactPhone: data.contactPhone || "",
        auditByName: data.auditByName || "",
        auditDate: data.auditDate || null,
        adjustReason: data.adjustReason || "",
        remark: data.remark || "",
        billStatus: data.billStatus
      };
      const entries = data.entryList || [];
      this.detailList = entries.map((e, idx) => ({
        materialId: e.materialId,
        materialCode: e.materialCode || "",
        materialName: e.materialName || "",
        speci: e.speci || "",
        model: e.model || "",
        unit: e.unitName || "",
        oldPrice: e.oldPrice,
        newPrice: e.newPrice,
        financeClass: e.financeClass || "",
        manufacturer: e.manufacturer || "",
        regNo: e.regNo || "",
        regValidDate: e.regValidDate || "",
        packSpeci: e.packSpeci || "",
        index: idx + 1
      }));
      this.detailSelection = [];
      this.title = readonly ? "调价详情" : (data.id ? "修改调价" : "添加调价");
      this.showEditDialog();
    },
    resetForm() {
      const nick =
        (this.$store.getters.nickName) ||
        (this.$store.state.user && this.$store.state.user.nickName) ||
        "";
      this.formReadonly = false;
      this.form = {
        id: null,
        billNo: "",
        adjustType: "archive",
        supplierId: null,
        billDate: this.getEndDate(),
        createByName: nick,
        contactName: "",
        contactPhone: "",
        auditByName: "",
        auditDate: null,
        adjustReason: "",
        remark: "",
        billStatus: "0"
      };
      this.detailList = [];
      this.detailSelection = [];
    },
    // 取消按钮：v-show 瞬时隐藏，再异步清空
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

    cancel() {
      this.open = false;
      this.dialogMaterialShow = false;
      this.$nextTick(() => {
        requestAnimationFrame(() => {
          this.resetForm();
        });
      });
    },
    handleBatchSubmit() {
      if (!this.ids.length) {
        this.$modal.msgError("请先选择要提交的单据");
        return;
      }
      const invalid = (this.selectedRows || []).filter((r) => !this.isEditableStatus(r.billStatus) || String(r.billStatus) !== "0");
      if (invalid.length) {
        const info = invalid.map((r) => `${r.billNo || r.id}(${this.billStatusLabel(r.billStatus)})`).join("，");
        this.$modal.msgError("只能提交未提交状态的单据：" + info);
        return;
      }
      const nos = (this.selectedRows || []).map((r) => r.billNo).filter(Boolean).join("，");
      this.$modal
        .confirm("确定提交选中的 " + this.ids.length + " 张调价单吗？\n单号：" + nos)
        .then(() => submitPriceAdjust(this.ids))
        .then(() => {
          this.$modal.msgSuccess("提交成功");
          this.getList();
        })
        .catch(() => {});
    },
    handleAddDetail() {
      if (!this.form.supplierId) {
        this.$message({ message: "请先选择供应商", type: "warning" });
        return;
      }
      this.dialogMaterialShow = true;
    },
    closeMaterialDialog() {
      this.dialogMaterialShow = false;
    },
    selectMaterialData(val) {
      const rows = Array.isArray(val) ? val : [];
      rows.forEach((item) => {
        const material = item.material || item;
        const exists = this.detailList.some(
          (d) => d.materialId != null && d.materialId === (material.id || item.id)
        );
        if (exists) return;
        this.detailList.push({
          materialId: material.id || item.id,
          materialCode: material.code || "",
          materialName: material.name || "",
          speci: material.speci || "",
          model: material.model || "",
          unit: (material.fdUnit && material.fdUnit.unitName) || material.unitName || "",
          oldPrice: item.unitPrice != null ? item.unitPrice : (material.price != null ? material.price : null),
          newPrice: null,
          financeClass:
            (material.fdFinanceCategory && material.fdFinanceCategory.financeCategoryName) || "",
          manufacturer:
            (material.fdFactory && material.fdFactory.factoryName) || material.factoryName || "",
          supplierName: (material.supplier && material.supplier.name) || "",
          regNo: material.registerNo || "",
          regValidDate: material.periodDate || "",
          packSpeci: material.packageSpeci || ""
        });
      });
      this.detailList.forEach((row, idx) => {
        row.index = idx + 1;
      });
    },
    onNewPriceInput(row) {
      if (!row) return;
      let v = row.newPrice;
      if (v === "" || v == null) {
        row.newPrice = null;
        return;
      }
      // 仅允许数字与小数点，与原价/单价同为数值类型
      v = String(v).replace(/[^\d.]/g, "");
      const parts = v.split(".");
      if (parts.length > 2) {
        v = parts[0] + "." + parts.slice(1).join("");
      }
      if (v === "" || v === ".") {
        row.newPrice = v === "." ? "0." : null;
        return;
      }
      const num = Number(v);
      row.newPrice = Number.isNaN(num) ? null : (v.endsWith(".") ? v : num);
    },
    handleDeleteDetail() {
      if (!this.detailSelection.length) {
        this.$message({ message: "请先勾选要删除的明细", type: "warning" });
        return;
      }
      const removeIds = new Set(
        this.detailSelection.map((r) => r.materialId).filter((id) => id != null)
      );
      this.detailList = this.detailList
        .filter((r) => !removeIds.has(r.materialId))
        .map((r, idx) => ({ ...r, index: idx + 1 }));
      this.detailSelection = [];
    },
    handleDetailSelectionChange(selection) {
      this.detailSelection = selection || [];
    },
    getSummaries(param) {
      const { columns } = param;
      const sums = columns.map(() => "");
      let placed = false;
      columns.forEach((column, index) => {
        if (column.type === "selection") {
          sums[index] = "";
          return;
        }
        if (!placed && (column.property === "index" || column.label === "序号")) {
          sums[index] = "合计";
          placed = true;
        }
      });
      return sums;
    },
    buildSavePayload() {
      return {
        id: this.form.id || undefined,
        billNo: this.form.billNo || undefined,
        adjustType: this.form.adjustType,
        supplierId: this.form.supplierId,
        billDate: this.form.billDate,
        contactName: this.form.contactName,
        contactPhone: this.form.contactPhone,
        adjustReason: this.form.adjustReason,
        remark: this.form.remark,
        entryList: (this.detailList || []).map((d, idx) => ({
          materialId: d.materialId,
          materialCode: d.materialCode,
          materialName: d.materialName,
          speci: d.speci,
          model: d.model,
          unitName: d.unit,
          oldPrice: d.oldPrice,
          newPrice: d.newPrice === "" || d.newPrice == null ? null : Number(d.newPrice),
          financeClass: d.financeClass,
          manufacturer: d.manufacturer,
          regNo: d.regNo,
          regValidDate: d.regValidDate,
          packSpeci: d.packSpeci,
          lineNo: idx + 1
        }))
      };
    },
    submitForm() {
      if (this.formReadonly) {
        return;
      }
      if (this.form.id != null && this.isAuditedStatus(this.form.billStatus)) {
        this.$modal.msgWarning("已审核的单据不可修改");
        return;
      }
      if (!this.form.adjustType) {
        this.$modal.msgError("请选择调价类型");
        return;
      }
      if (!this.form.supplierId) {
        this.$modal.msgError("请选择供应商");
        return;
      }
      if (!this.detailList || !this.detailList.length) {
        this.$modal.msgError("请添加调价明细");
        return;
      }
      const missingPrice = this.detailList.some(
        (d) => d.newPrice === "" || d.newPrice == null || Number.isNaN(Number(d.newPrice))
      );
      if (missingPrice) {
        this.$modal.msgError("请填写现价");
        return;
      }
      const payload = this.buildSavePayload();
      const isUpdate = this.form.id != null;
      this.saving = true;
      const req = isUpdate ? updatePriceAdjust(payload) : addPriceAdjust(payload);
      req
        .then((res) => {
          const data = (res && res.data) || res || {};
          if (data.id != null) {
            this.form.id = data.id;
          }
          if (data.billNo) {
            this.form.billNo = data.billNo;
          }
          this.$modal.msgSuccess(isUpdate ? "保存成功" : "新增成功，单号：" + (this.form.billNo || ""));
          this.getList();
        })
        .finally(() => {
          this.saving = false;
        });
    },
    handlePrint() {
      // 打印功能后续实现
    },
    handleExport() {
      this.$modal.msg("导出功能开发中");
    }
  }
};
</script>

<style scoped>
/* 底栏尺寸由非 scoped 的到货验收对齐样式接管，避免 scoped 额外 padding 撑高 */
.apply-pager-bar .pagination-summary {
  flex: 1 1 auto;
}
.apply-pager-bar .pagination-container {
  margin-top: 0 !important;
  margin-left: auto;
}

/* 弹窗打开时去掉页底留白，避免露出灰色底边 */
.app-container.price-adjust-page.is-modal-open {
  padding-bottom: 0 !important;
}

/* 弹窗：对齐到货验收——左右外扩抵消 padding，顶部保留 8px 与页签间隙 */
::v-deep .local-modal-mask{
  position: absolute;
  left: -8px;
  right: -8px;
  top: 0;
  bottom: 0;
  width: auto;
  height: auto;
  background: rgba(0, 0, 0, 0.3);
  z-index: 1000;
  display: flex;
  align-items: stretch;
  justify-content: stretch;
  overflow: hidden;
}
::v-deep .local-modal-content{
  background: #fff;
  width: 100%;
  height: 100%;
  min-height: 100%;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
}
::v-deep .local-modal-content.apply-modal-root-content{
  position: relative;
  padding-bottom: 0;
  overflow: hidden;
  background: #fff;
}
::v-deep .modal-header{
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 6px 8px;
  border-bottom: 1px solid #ebeef5;
  background: #ebeef5;
  min-height: 40px;
  flex: 0 0 auto;
}
::v-deep .modal-title{
  font-size: 16px;
  font-weight: 600;
  color: #303133;
  line-height: 1.4;
}
::v-deep .close-btn{
  border: none;
  background: transparent;
}
::v-deep .close-btn:hover{
  background: #f56c6c !important;
  border-color: #f56c6c !important;
  color: #fff !important;
}
/* 仅主弹窗表单，避免嵌套「添加明细」顶部留白被吃掉 */
::v-deep .local-modal-content > .el-form.modal-form-compact:not(.material-filter-form){
  flex: 1;
  min-height: 0;
  overflow: hidden;
  padding: 8px 0 0;
  margin-bottom: 0;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
}

.detail-text-cell-2line {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  word-break: break-all;
  line-height: 1.35;
  white-space: normal;
}
.modal-fade-enter-active,
.modal-fade-leave-active {
  transition: opacity 0.2s ease;
}
.modal-fade-enter,
.modal-fade-leave-to {
  opacity: 0;
}
.modal-zoom-enter-active,
.modal-zoom-leave-active {
  transition: transform 0.2s ease, opacity 0.2s ease;
}
.modal-zoom-enter,
.modal-zoom-leave-to {
  transform: scale(0.98);
  opacity: 0;
}
</style>

<style>
/*
 * 非 scoped：对齐到货验收——通栏铺满、上下仅 4px 间距，左右无额外内缩
 */
.app-container.price-adjust-page.is-modal-open {
  padding-bottom: 0 !important;
}
.app-container.price-adjust-page .local-modal-mask {
  left: -8px !important;
  right: -8px !important;
  top: 0 !important;
  bottom: 0 !important;
  width: auto !important;
  height: auto !important;
  position: absolute !important;
  overflow: hidden !important;
}

/* 仅主弹窗表单；勿覆盖添加明细嵌套层 material-filter-form 顶部 8px 留白 */
.app-container.price-adjust-page .local-modal-content > .el-form.modal-form-compact:not(.material-filter-form) {
  padding: 8px 0 0 !important;
  box-sizing: border-box;
  background: #fff !important;
}

/* —— 1. 主弹窗表头容器（不含添加明细嵌套层） —— */
.app-container.price-adjust-page .local-modal-content > .el-form.modal-form-compact:not(.material-filter-form) .apply-modal-query-panel {
  flex: 0 0 auto;
  margin: 0 !important;
  width: 100% !important;
  max-width: 100% !important;
  box-sizing: border-box;
  padding: 12px 8px !important;
  border-radius: 0 !important;
  border: none !important;
  border-bottom: 1px solid #e8ecf1 !important;
  box-shadow: none !important;
  background: #fff !important;
}
.app-container.price-adjust-page .local-modal-content .apply-modal-query-panel .el-row {
  margin-bottom: 10px;
}
.app-container.price-adjust-page .local-modal-content .apply-modal-query-panel .el-row:last-child {
  margin-bottom: 0;
}
.app-container.price-adjust-page .local-modal-content .apply-modal-query-panel .apply-modal-form-row.el-row {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: 12px;
  margin-left: 0 !important;
  margin-right: 0 !important;
  padding-left: 12px;
  box-sizing: border-box;
}
.app-container.price-adjust-page .local-modal-content .apply-modal-query-panel .apply-modal-form-row > .el-col {
  width: auto !important;
  flex: 0 0 auto;
  max-width: none;
  padding-left: 0 !important;
  padding-right: 0 !important;
}
.app-container.price-adjust-page .local-modal-content .apply-modal-query-panel .apply-modal-form-row .el-form-item {
  margin-bottom: 0;
  white-space: nowrap;
  display: inline-flex;
  align-items: center;
  vertical-align: top;
}
.app-container.price-adjust-page .local-modal-content .apply-modal-query-panel .apply-modal-form-row .el-form-item__label {
  float: none;
  width: auto !important;
  flex: 0 0 auto;
  text-align: left;
  padding-right: 6px;
  line-height: 28px;
  height: 28px;
  font-size: 13px;
}
.app-container.price-adjust-page .local-modal-content .apply-modal-query-panel .apply-modal-form-row .el-form-item__content {
  flex: 0 0 auto;
  margin-left: 0 !important;
  line-height: 28px;
}
.app-container.price-adjust-page .local-modal-content .apply-modal-query-panel .el-form-item.apply-modal-label-required .el-form-item__label {
  color: #f56c6c !important;
}
.app-container.price-adjust-page .local-modal-content .apply-modal-query-panel .el-form-item.apply-modal-label-required.is-required .el-form-item__label::before {
  content: none !important;
  display: none !important;
}
.app-container.price-adjust-page .local-modal-content .modal-form-compact .el-input__inner {
  height: 28px !important;
  line-height: 28px !important;
  font-size: 13px !important;
}
.app-container.price-adjust-page .local-modal-content .apply-modal-query-panel .form-item-header-billno .el-input,
.app-container.price-adjust-page .local-modal-content .apply-modal-query-panel .apply-modal-field--compact .el-input,
.app-container.price-adjust-page .local-modal-content .apply-modal-query-panel .apply-modal-field--compact .el-select,
.app-container.price-adjust-page .local-modal-content .apply-modal-query-panel .apply-modal-field--compact .header-field-select-compact {
  width: 162px !important;
  max-width: 162px !important;
}
.app-container.price-adjust-page .local-modal-content .apply-modal-query-panel .apply-modal-field--standard .el-input,
.app-container.price-adjust-page .local-modal-content .apply-modal-query-panel .apply-modal-field--standard .el-select,
.app-container.price-adjust-page .local-modal-content .apply-modal-query-panel .apply-modal-field--standard .el-date-editor {
  width: 140px !important;
  max-width: 140px !important;
}
.app-container.price-adjust-page .local-modal-content .apply-modal-query-panel .apply-modal-field--date .el-date-editor {
  width: 150px !important;
  max-width: 150px !important;
}
/* 备注 ≈ 两个紧凑输入框 */
.app-container.price-adjust-page .local-modal-content .apply-modal-query-panel .apply-modal-field--remark {
  width: auto !important;
  flex: 0 0 auto !important;
  max-width: none !important;
}
.app-container.price-adjust-page .local-modal-content .apply-modal-query-panel .apply-modal-field--remark .el-form-item {
  width: auto;
  display: inline-flex;
  white-space: nowrap;
}
.app-container.price-adjust-page .local-modal-content .apply-modal-query-panel .apply-modal-field--remark .el-form-item__content {
  flex: 0 0 auto;
}
.app-container.price-adjust-page .local-modal-content .apply-modal-query-panel .apply-modal-field--remark .el-input {
  width: 336px !important;
  max-width: 336px !important;
}

/* —— 2. 主弹窗按钮行（不含添加明细嵌套层） —— */
.app-container.price-adjust-page .local-modal-content > .el-form.modal-form-compact:not(.material-filter-form) .apply-modal-toolbar.list-toolbar {
  flex: 0 0 auto !important;
  display: flex !important;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin: 4px 0 !important;
  width: 100% !important;
  max-width: 100% !important;
  box-sizing: border-box;
  padding: 6px 12px !important;
  background: #fff !important;
  border: none !important;
  border-top: 1px solid #e8ecf1 !important;
  border-bottom: 1px solid #e8ecf1 !important;
  border-radius: 0 !important;
  box-shadow: none !important;
  overflow: visible !important;
}
.app-container.price-adjust-page .local-modal-content > .el-form.modal-form-compact:not(.material-filter-form) .apply-modal-toolbar .list-toolbar-left {
  display: inline-flex !important;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  padding-left: 0;
}
.app-container.price-adjust-page .local-modal-content > .el-form.modal-form-compact:not(.material-filter-form) .apply-modal-detail-title {
  font-size: 14px;
  font-weight: 600;
  color: #334155;
  margin-right: 4px;
  line-height: 32px;
}

/* —— 3. 主弹窗明细框 —— */
.app-container.price-adjust-page .local-modal-content > .el-form.modal-form-compact:not(.material-filter-form) .apply-modal-table-panel {
  margin: 0 !important;
  width: 100% !important;
  max-width: 100% !important;
  box-sizing: border-box;
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  flex-direction: column;
  background: #fff !important;
  border: none !important;
  border-top: 1px solid #e8ecf1 !important;
  border-radius: 0 !important;
  box-shadow: none !important;
  overflow: hidden;
}
.app-container.price-adjust-page .local-modal-content > .el-form.modal-form-compact:not(.material-filter-form) .apply-modal-table-panel .table-wrapper {
  flex: 1;
  min-height: 0;
  overflow: hidden;
  width: 100%;
  box-sizing: border-box;
}
.app-container.price-adjust-page .local-modal-content > .el-form.modal-form-compact:not(.material-filter-form) .apply-modal-table-panel .apply-detail-table {
  margin-bottom: 0 !important;
  border-radius: 0 !important;
  box-shadow: none !important;
}

/* 明细表头高度：与到货验收一致 34px */
.app-container.price-adjust-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__header-wrapper th,
.app-container.price-adjust-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__header-wrapper th.el-table__cell,
.app-container.price-adjust-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-header-wrapper th,
.app-container.price-adjust-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-header-wrapper th.el-table__cell {
  background-color: #f1f5f9 !important;
  color: #334155 !important;
  font-size: 13px !important;
  font-weight: 600 !important;
  border-right-color: #e2e8f0 !important;
  border-bottom-color: #e2e8f0 !important;
  padding-top: 4px !important;
  padding-bottom: 4px !important;
  height: 34px !important;
}
.app-container.price-adjust-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__header-wrapper th .cell,
.app-container.price-adjust-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__fixed-header-wrapper th .cell {
  color: #334155 !important;
  font-size: 13px !important;
  font-weight: 600 !important;
  text-align: center !important;
  line-height: 20px !important;
}

/* 合计行 */
.app-container.price-adjust-page .local-modal-content .modal-detail-section .el-table.apply-detail-table > .el-table__footer-wrapper,
.app-container.price-adjust-page .local-modal-content .modal-detail-section .el-table.apply-detail-table .el-table__fixed-footer-wrapper {
  display: block !important;
  visibility: visible !important;
  opacity: 1 !important;
  background-color: #f1f5f9 !important;
  position: relative;
  z-index: 30 !important;
}
.app-container.price-adjust-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__footer-wrapper tr {
  height: 38px !important;
}
.app-container.price-adjust-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__footer-wrapper td,
.app-container.price-adjust-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__footer-wrapper td.el-table__cell {
  height: 38px !important;
  min-height: 38px !important;
  padding: 6px 0 !important;
  line-height: 24px !important;
  box-sizing: border-box !important;
  background-color: #f1f5f9 !important;
  color: #334155 !important;
  font-size: 13px !important;
  font-weight: 600 !important;
  border-top: 1px solid #e2e8f0 !important;
  border-bottom: none !important;
}
.app-container.price-adjust-page .local-modal-content .modal-detail-section .apply-detail-table .el-table__footer-wrapper td .cell {
  color: #334155 !important;
  font-size: 13px !important;
  font-weight: 600 !important;
  line-height: 24px !important;
  text-align: center !important;
}

/* 添加明细嵌套弹窗：与到货验收 RK-添加明细一致 */
.app-container.price-adjust-page .apply-modal-root-content > .material-filter-mask.material-filter-mask--nested {
  position: absolute;
  left: 0;
  right: -8px;
  top: 0;
  bottom: 0;
  width: auto;
  box-sizing: border-box;
  z-index: 3100;
}
.app-container.price-adjust-page .apply-modal-root-content > .material-filter-mask.material-filter-mask--nested .modal-header {
  padding: 6px 8px !important;
  background: #ebeef5 !important;
  min-height: 40px !important;
  border-bottom: 1px solid #ebeef5 !important;
}
.app-container.price-adjust-page .apply-modal-root-content > .material-filter-mask.material-filter-mask--nested .modal-title {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
  line-height: 1.4;
}
html body .app-container.price-adjust-page .apply-modal-root-content > .material-filter-mask.material-filter-mask--nested > .local-modal-content.material-filter-modal--nested.apply-inbound-nested-modal {
  height: 100% !important;
  max-height: 100% !important;
  min-height: 0 !important;
}
.app-container.price-adjust-page .apply-modal-root-content > .material-filter-mask.material-filter-mask--nested > .material-filter-modal--nested {
  width: 100%;
  height: 100%;
  max-height: 100%;
  min-height: 0;
  overflow: hidden;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
}
html body .app-container.price-adjust-page .apply-inbound-nested-modal > .material-filter-form.modal-form-compact {
  padding: 8px 0 12px !important;
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: #fff !important;
  box-sizing: border-box !important;
}
/* 标题栏与搜索容器之间可见留白（与到货验收 RK-添加明细一致） */
html body .app-container.price-adjust-page .apply-inbound-nested-modal .material-filter-form > .apply-modal-query-panel {
  margin-top: 0 !important;
  margin-bottom: 0 !important;
  padding: 12px 8px !important;
  border-radius: 0 !important;
  border-left: none !important;
  border-right: none !important;
  border-top: 1px solid #e8ecf1 !important;
  border-bottom: 1px solid #e8ecf1 !important;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04) !important;
  background: #fff !important;
}
.app-container.price-adjust-page .apply-inbound-nested-modal .apply-modal-toolbar.list-toolbar {
  margin-top: 4px !important;
  margin-bottom: 4px !important;
  padding: 8px 14px !important;
  background: #fff !important;
  border-radius: 0 !important;
  border-left: none !important;
  border-right: none !important;
  border-top: 1px solid #e8ecf1 !important;
  border-bottom: 1px solid #e8ecf1 !important;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.03) !important;
}
.app-container.price-adjust-page .apply-inbound-nested-modal .material-filter-form > .apply-table-panel {
  flex: 1 1 auto;
  min-height: 0;
  margin-bottom: 0;
}

/* 原价/现价：仅单元格内容红色，表头不变色 */
.app-container.price-adjust-page .apply-detail-table .price-cell-red {
  color: #f56c6c;
  font-weight: 500;
}
.app-container.price-adjust-page .apply-detail-table .price-input-red .el-input__inner {
  color: #f56c6c !important;
  font-weight: 500;
}
.app-container.price-adjust-page .apply-detail-table .detail-input-compact .el-input__inner {
  height: 28px;
  line-height: 28px;
  padding: 0 8px;
  text-align: center;
}

/* 主列表底栏/行高：与到货验收完完全全一致 */
html body .app-container.price-adjust-page .apply-pagination-wrap,
html body .app-container.price-adjust-page .apply-pagination-wrap.apply-pager-bar {
  flex: 0 0 auto !important;
  margin: 0 !important;
  padding: 8px 14px !important;
  position: relative !important;
  top: auto !important;
  line-height: 1 !important;
  box-sizing: border-box !important;
  background: #fff !important;
  border: none !important;
  border-top: none !important;
  border-radius: 0 0 10px 10px;
  display: flex !important;
  justify-content: space-between !important;
  align-items: center !important;
  flex-wrap: nowrap !important;
  gap: 0 12px !important;
  min-height: 0 !important;
  height: auto !important;
  max-height: none !important;
  z-index: 2 !important;
  overflow: hidden !important;
}
html body .app-container.price-adjust-page .apply-pagination-wrap .pagination-summary {
  margin: 0 !important;
  padding: 0 !important;
  line-height: 28px !important;
  flex: 1 1 auto !important;
}
html body .app-container.price-adjust-page .apply-pagination-wrap .pagination-container {
  position: relative !important;
  height: auto !important;
  min-height: 0 !important;
  margin: 0 !important;
  margin-left: auto !important;
  padding: 0 !important;
  background: transparent !important;
  border: none !important;
  box-shadow: none !important;
  display: flex !important;
  align-items: center !important;
  justify-content: flex-end !important;
  overflow: visible !important;
  box-sizing: border-box !important;
  transform: none !important;
}
html body .app-container.price-adjust-page .apply-pagination-wrap .pagination-container .el-pagination {
  position: static !important;
  float: none !important;
  margin: 0 !important;
  padding: 0 !important;
  display: inline-flex !important;
  align-items: center !important;
  height: 28px !important;
  line-height: 28px !important;
  font-weight: normal !important;
}
html body .app-container.price-adjust-page .apply-pagination-wrap .pagination-container .el-pagination .btn-prev,
html body .app-container.price-adjust-page .apply-pagination-wrap .pagination-container .el-pagination .btn-next,
html body .app-container.price-adjust-page .apply-pagination-wrap .pagination-container .el-pagination .el-pager li {
  min-width: 28px !important;
  height: 28px !important;
  line-height: 28px !important;
  margin: 0 3px !important;
  box-sizing: border-box !important;
}
html body .app-container.price-adjust-page .apply-pagination-wrap .pagination-container .el-pagination .el-pagination__sizes .el-input__inner,
html body .app-container.price-adjust-page .apply-pagination-wrap .pagination-container .el-pagination .el-pagination__editor .el-input__inner {
  height: 28px !important;
  line-height: 28px !important;
}
html body .app-container.price-adjust-page .apply-main-table .el-table__header-wrapper th,
html body .app-container.price-adjust-page .apply-main-table .el-table__header-wrapper th.el-table__cell,
html body .app-container.price-adjust-page .apply-main-table .el-table__fixed-header-wrapper th,
html body .app-container.price-adjust-page .apply-main-table .el-table__fixed-header-wrapper th.el-table__cell,
html body .app-container.price-adjust-page .apply-main-table .el-table__fixed-right-header-wrapper th,
html body .app-container.price-adjust-page .apply-main-table .el-table__fixed-right-header-wrapper th.el-table__cell {
  padding-top: 0 !important;
  padding-bottom: 0 !important;
  height: 42px !important;
  vertical-align: middle !important;
  box-sizing: border-box !important;
}
html body .app-container.price-adjust-page .apply-main-table .el-table__header-wrapper th .cell,
html body .app-container.price-adjust-page .apply-main-table .el-table__fixed-header-wrapper th .cell,
html body .app-container.price-adjust-page .apply-main-table .el-table__fixed-right-header-wrapper th .cell {
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  height: 42px !important;
  line-height: 20px !important;
  padding-left: 6px !important;
  padding-right: 6px !important;
  box-sizing: border-box !important;
}
html body .app-container.price-adjust-page .apply-main-table .el-table__body td.el-table__cell,
html body .app-container.price-adjust-page .apply-main-table .el-table__fixed-body-wrapper td.el-table__cell,
html body .app-container.price-adjust-page .apply-main-table .el-table__fixed-right .el-table__body td.el-table__cell {
  padding-top: 0 !important;
  padding-bottom: 0 !important;
  height: 42px !important;
  box-sizing: border-box !important;
  vertical-align: middle !important;
}
html body .app-container.price-adjust-page .apply-main-table .el-table__body td.el-table__cell > .cell,
html body .app-container.price-adjust-page .apply-main-table .el-table__fixed-body-wrapper td.el-table__cell > .cell,
html body .app-container.price-adjust-page .apply-main-table .el-table__fixed-right .el-table__body td.el-table__cell > .cell {
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
  height: 42px !important;
  line-height: 22px !important;
  padding-left: 6px !important;
  padding-right: 6px !important;
  box-sizing: border-box !important;
}
html body .app-container.price-adjust-page .apply-table-panel > .apply-main-table {
  margin-bottom: 0 !important;
  overflow: visible !important;
}
html body .app-container.price-adjust-page .apply-main-table .el-table__body-wrapper {
  z-index: 5 !important;
  overflow: auto !important;
  overscroll-behavior: contain;
  -webkit-overflow-scrolling: touch;
  position: relative !important;
}
</style>
