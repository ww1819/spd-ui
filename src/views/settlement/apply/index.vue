<template>
  <div class="app-container list-page settlement-apply-page" :class="{ 'is-modal-open': open || viewOpen }">
    <div class="form-fields-container list-query-panel" v-show="showSearch">
      <el-form :model="queryParams" ref="queryForm" size="small" :inline="true" class="query-form">
        <el-row :gutter="16" class="query-row-first">
          <el-col :span="24" class="query-row-first-inner">
            <el-input
              v-model="queryParams.billNo"
              placeholder="结算单号"
              clearable
              class="apply-query-input apply-query-field"
              @keyup.enter.native="handleQuery"
            />
            <div class="query-select-wrapper more-search-select-wrap apply-query-field">
              <SelectSupplier v-model="queryParams.supplierId"/>
            </div>
            <div class="query-select-wrapper more-search-select-wrap apply-query-field">
              <SelectWarehouse v-model="queryParams.warehouseId" excludeWarehouseType="高值"/>
            </div>
            <div class="query-actions">
              <el-button type="primary" size="small" class="spd-btn spd-btn--primary" @click="handleQuery">搜索</el-button>
              <el-button size="small" class="spd-btn spd-btn--secondary" @click="resetQuery">重置</el-button>
            </div>
          </el-col>
        </el-row>

        <el-row :gutter="16" class="query-row-second">
          <el-col :span="24" class="query-row-second-inner">
            <el-form-item class="query-date-range-form-item query-item-inline">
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
              <el-select v-model="queryParams.billStatus" placeholder="单据状态"
                         clearable class="apply-query-field">
                <el-option v-for="dict in dict.type.biz_status"
                           :key="dict.value"
                           :label="dict.label"
                           :value="dict.value"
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
          class="spd-btn spd-btn--primary"
          @click="handleAdd"
          v-hasPermi="['settlement:apply:add', 'settlement:apply:list']"
        >新增</el-button>
        <el-button
          size="small"
          class="spd-btn spd-btn--secondary"
          @click="handleExport"
          v-hasPermi="['settlement:apply:export', 'settlement:apply:list']"
        >导出</el-button>
      </div>
      <div class="list-toolbar-right">
        <right-toolbar :showSearch.sync="showSearch" @queryTable="getList"></right-toolbar>
      </div>
    </el-row>

    <div class="apply-table-panel" ref="tablePanel">
    <el-table ref="applyMainTable" v-loading="loading" :data="warehouseList" class="table-compact apply-main-table"
              show-summary :summary-method="getTotalSummaries"
              :row-class-name="warehouseListIndex"
              @selection-change="handleSelectionChange" :height="mainTableHeight" border stripe>
<!--      <el-table-column type="selection" width="55" align="center" />-->
      <el-table-column label="序号" align="center" prop="index" show-overflow-tooltip resizable />
      <el-table-column label="结算单号" align="center" prop="billNo" width="180" show-overflow-tooltip resizable>
        <template slot-scope="scope">
          <el-button type="text" @click="handleView(scope.row)">
            <span>{{ scope.row.billNo }}</span>
          </el-button>
        </template>
      </el-table-column>
      <el-table-column label="供应商" align="center" prop="supplier.name" width="180" show-overflow-tooltip resizable/>
      <el-table-column label="仓库" align="center" prop="warehouse.name" show-overflow-tooltip resizable v-if="false" />
      <el-table-column label="金额" align="center" prop="totalAmount" show-overflow-tooltip resizable >
        <template slot-scope="scope">
          <span v-if="scope.row.totalAmount">{{ scope.row.totalAmount | formatCurrency}}</span>
          <span v-else>--</span>
        </template>
      </el-table-column>
      <el-table-column label="单据状态" align="center" prop="billStatus" show-overflow-tooltip resizable>
        <template slot-scope="scope">
          <dict-tag :options="dict.type.biz_status" :value="scope.row.billStatus"/>
        </template>
      </el-table-column>

      <el-table-column label="制单人" align="center" prop="creater.nickName" show-overflow-tooltip resizable />
      <el-table-column label="制单日期" align="center" prop="billDate" width="180" show-overflow-tooltip resizable>
        <template slot-scope="scope">
          <span>{{ parseTime(scope.row.billDate, '{y}-{m}-{d}') }}</span>
        </template>
      </el-table-column>
      <el-table-column label="引用单号" align="center" prop="refBillNo" width="180" show-overflow-tooltip resizable v-if="false"/>
      <el-table-column label="备注" align="center" prop="remark" show-overflow-tooltip resizable />
      <el-table-column label="操作" align="center" class-name="small-padding fixed-width" width="180" fixed="right">
        <template slot-scope="scope">
          <span style="white-space: nowrap;">
            <el-button
              size="small"
              type="text"
              icon="el-icon-edit"
              @click="handleUpdate(scope.row)"
              v-hasPermi="['settlement:apply:edit']"
              v-if="scope.row.billStatus != 2"
            >修改</el-button>
            <el-button
              size="small"
              type="text"
              icon="el-icon-delete"
              @click="handleDelete(scope.row)"
              v-hasPermi="['settlement:apply:remove']"
              v-if="scope.row.billStatus != 2"
            >删除</el-button>
            <el-button
              size="small"
              type="text"
              icon="el-icon-view"
              @click="handleView(scope.row)"
              v-hasPermi="['settlement:apply:query']"
            >查看</el-button>
          </span>
        </template>
      </el-table-column>
    </el-table>

    <div class="apply-pagination-wrap" ref="paginationWrap">
    <pagination
      :total="total"
      :page.sync="queryParams.pageNum"
      :limit.sync="queryParams.pageSize"
      @pagination="getList"
    />
    </div>
    </div>

    <!-- 添加或修改结算对话框 -->
    <SettlementApplyEditDialog
      v-if="editDialogMounted"
      v-show="open"
    />
    <SettlementApplyViewDialog
      v-if="viewDialogMounted"
      v-show="viewOpen"
    />

    <!-- 3、使用组件 -->
    <SelectMaterialFilter
      v-show="DialogComponentShow"
      :DialogComponentShow="DialogComponentShow"
      :supplierValue="supplierValue"
      @closeDialog="closeDialog"
      @selectData="selectData"
    ></SelectMaterialFilter>


  </div>
</template>

<script>
import { listSettlement, getSettlement, delSettlement, addSettlement, updateSettlement, getSettlementDetails } from "@/api/settlement/settlement";
import { listSupplierAll } from "@/api/foundation/supplier";
import SelectSupplier from '@/components/SelectModel/SelectSupplier';
import SelectWarehouse from '@/components/SelectModel/SelectWarehouse';
import SelectMaterialFilter from '@/components/SelectModel/SelectMaterialFilter';
import { assertBillHasEntries } from '@/utils/billEntryValidate';

export default {
  name: "SettlementApply",
  dicts: ['biz_status','bill_type','way_status'],
  components: {
    SelectSupplier,
    SelectWarehouse,
    SelectMaterialFilter,
    SettlementApplyEditDialog: () => import('./components/SettlementApplyEditDialog'),
    SettlementApplyViewDialog: () => import('./components/SettlementApplyViewDialog')
  },
  data() {
    return {
      // 遮罩层
      loading: false, // A2：延后拉数前勿卡住转圈
      DialogComponentShow: false,
      supplierValue: "",
      isShow: true,
      // 选中数组
      ids: [],
      // 子表选中数据
      checkedStkIoBillEntry: [],
      // 非单个禁用
      single: true,
      pickerBeginTimeOptions: {
        disabledDate(time) {
          return time.getTime() > Date.now();
        },
      },
      pickerEndTimeOptions: {
        disabledDate(time) {
          return time.getTime() < Date.now();
        },
      },
      // 非多个禁用
      multiple: true,
      // 显示搜索条件
      showSearch: true,
      mainTableHeight: 400,
      // 总条数
      total: 0,
      // 入库表格数据
      warehouseList: [],
      stkMaterialList: [],
      // 入库明细表格数据
      stkIoBillEntryList: [],
      // 供应商列表
      supplierList: [],
      supplierLoading: false,
      selectedSupplierId: null,
      allSettlementEntries: [], // 缓存所有结算明细数据
      // 弹出层标题
      title: "",
      // 是否显示弹出层
      open: false,
      // 方案 A：首次打开后保持挂载
      editDialogMounted: false,
      //是否显示
      action: true,
      // 查看弹窗相关
      viewOpen: false,
      viewDialogMounted: false,
      viewForm: {},
      viewStkIoBillEntryList: [],
      // 查询参数
      queryParams: {
        pageNum: 1,
        pageSize: 10,
        billNo: null,
        supplierId: null,
        supplerId: null,
        billDate: null,
        warehouseId: null,
        departmentId: null,
        billStatus: null,
        userId: null,
        billType: null,
        beginDate: this.getStatDate(),
        endDate: this.getEndDate(),
      },
      // 表单参数
      form: {},
      // 表单校验
      rules: {
        supplerId: [
          { required: true, message: "供应商不能为空", trigger: "blur" }
        ],
        warehouseId: [
          // 结算单生成时，仓库可以为空（因为结算单不直接关联仓库，而是关联明细）
          // { required: true, message: "仓库不能为空", trigger: "blur" }
        ],
        billType: [
          { required: true, message: "结算类型不能为空", trigger: "change" }
        ],
      }
    };
  },
  created() {
    // A2：与到货验收一致，不在 created 同步拉数
  },
  mounted() {
    this.$nextTick(() => {
      this.prefetchEditDialog();
    });
    window.addEventListener('resize', this.onApplyWindowResize);
    this.scheduleApplyLayoutRefresh();
    // A2：先画壳再拉列表
    this.$nextTick(() => {
      requestAnimationFrame(() => {
        this.getList();
      });
    });
  },
  beforeDestroy() {
    window.removeEventListener('resize', this.onApplyWindowResize);
  },
  watch: {
    showSearch() {
      this.$nextTick(() => this.updateMainTableHeight());
    },
    total() {
      this.$nextTick(() => this.updateMainTableHeight());
    }
  },
  methods: {
    /** 预热异步组件并隐藏挂载，首开只切 v-show */
    prefetchEditDialog() {
      const run = () => {
        import('./components/SettlementApplyEditDialog').catch(() => {});
        import('./components/SettlementApplyViewDialog').catch(() => {});
        if (!this.editDialogMounted) {
          this.editDialogMounted = true;
        }
        if (!this.viewDialogMounted) {
          this.viewDialogMounted = true;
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

    onApplyWindowResize() {
      this.updateMainTableHeight();
    },
    scheduleApplyLayoutRefresh() {
      const run = () => this.updateMainTableHeight();
      this.$nextTick(() => {
        run();
        requestAnimationFrame(() => {
          run();
          [50, 120, 300].forEach((ms) => setTimeout(run, ms));
        });
      });
    },
    updateMainTableHeight() {
      const panel = this.$refs.tablePanel;
      const pagWrap = this.$refs.paginationWrap;
      if (!panel || !panel.getBoundingClientRect) return;
      const panelH = panel.clientHeight || panel.getBoundingClientRect().height;
      if (!panelH) return;
      const pagH = Math.max((pagWrap && pagWrap.offsetHeight) || 0, 56) + 8;
      const next = Math.floor(panelH - pagH);
      const height = Math.max(200, next);
      if (Math.abs(this.mainTableHeight - height) >= 2) {
        this.mainTableHeight = height;
      }
      this.$nextTick(() => {
        const table = this.$refs.applyMainTable;
        if (table && table.doLayout) {
          table.doLayout();
        }
        this.$nextTick(() => {
          this.syncApplyTableSticky();
          requestAnimationFrame(() => this.syncApplyTableSticky());
        });
      });
    },
    syncApplyTableSticky() {
      const table = this.$refs.applyMainTable;
      const root = table && table.$el;
      if (!root) return;
      const bodyWrap = root.querySelector('.el-table__body-wrapper');
      if (!bodyWrap) return;
      const sw = Math.max(0, bodyWrap.offsetWidth - bodyWrap.clientWidth);
      root.style.setProperty('--apply-v-scrollbar', `${sw}px`);
    },
    getSummaries(param) {
      const { columns, data } = param;
      const sums = [];
      columns.forEach((column, index) => {
        if (index === 0) {
          sums[index] = '合计';
          return;
        }
        const values = data.map(item => Number(item[column.property]));
        if( index === 5){
          if (!values.every(value => isNaN(value))) {
            sums[index] = values.reduce((prev, curr) => {
              const value = Number(curr);
              if (!isNaN(value)) {
                return prev + curr;
              } else {
                return prev;
              }
            }, 0);
            sums[index] = this.formatSumByProp(sums[index], column.property);
          }

          if(index === 5){
            let res = parseFloat(sums[index]);
            if(!isNaN(res)){
              this.form.totalAmount = this.toMoneyStorage(res);
            }
          }
        }
      });
      return sums;
    },
    getTotalSummaries(param) {
      const { columns, data } = param;
      const sums = [];
      columns.forEach((column, index) => {
        if (index === 0) {
          sums[index] = '合计';
          return;
        }
        const values = data.map(item => Number(item[column.property]));
        if(index === 4){
          if (!values.every(value => isNaN(value))) {
            sums[index] = values.reduce((prev, curr) => {
              const value = Number(curr);
              if (!isNaN(value)) {
                return prev + curr;
              } else {
                return prev;
              }
            }, 0);
            sums[index] = this.formatSumByProp(sums[index], column.property);
          }
        }
      });
      return sums;
    },
    /** 查询结算列表 */
    getList() {
      this.loading = true;
      this.queryParams.billType = "501";
      const params = { ...this.queryParams };
      listSettlement(params).then(response => {
        this.warehouseList = response.rows;
        this.total = response.total;
        this.loading = false;
        this.scheduleApplyLayoutRefresh();
      }).catch(() => {
        this.loading = false;
        this.scheduleApplyLayoutRefresh();
      });
    },
    checkMaterialBtn() {
      if(!this.form.warehouseId) {
        this.$message({ message: '请先选择仓库', type: 'warning' })
        return
      }
      if(!this.selectedSupplierId && !this.form.supplerId) {
        this.$message({ message: '请先选择供应商', type: 'warning' })
        return
      }

      //打开"弹窗组件"
      this.DialogComponentShow = true
      this.supplierValue = this.selectedSupplierId || this.form.supplerId;
    },
    closeDialog() {
      //关闭“弹窗组件”
      this.DialogComponentShow = false
    },
    selectData(val) {
      //监听"弹窗组件"返回的数据
      this.selectRow = val;
      this.selectRow.forEach((item, index) => {

        let obj = {};

        obj.materialId = item.id;
        obj.qty = "";
        // 设置价格：优先使用item.price
        obj.unitPrice = item.price || item.unitPrice || 0;
        obj.amt = "";
        obj.batchNo = "";
        obj.batchNumber = "";
        obj.beginTime = "";
        obj.endTime = "";
        obj.remark = "";
        obj.material = item;

        this.stkIoBillEntryList.push(obj);
      });
    },
    /** 生成结算单 */
    handleGenerateSettlement() {
      // 验证必填项
      if (!this.selectedSupplierId && !this.form.supplerId) {
        this.$modal.msgError("请先选择供应商");
        return;
      }
      if (!this.stkIoBillEntryList || this.stkIoBillEntryList.length === 0) {
        this.$modal.msgError("请先添加结算明细");
        return;
      }
      // 验证明细数量非空
      const hasEmptyQty = this.stkIoBillEntryList.some(item =>
        !item.qty || String(item.qty).trim() === ''
      );
      if (hasEmptyQty) {
        this.$modal.msgError("结算明细数量不能为空");
        return;
      }
      
      // 如果是新增结算单，初始化表单数据
      if (!this.form.id) {
        // 确保供应商ID已设置
        this.form.supplerId = this.selectedSupplierId || this.form.supplerId;
        // 设置结算单状态为未审核（1=未审核，2=已审核）
        this.form.billStatus = '1';
        // 设置单据类型为结算单（501）
        this.form.billType = '501';
        // 设置制单人信息
        var userName = this.$store.state.user.name;
        var userId = this.$store.state.user.userId;
        this.form.createBy = userId;
        this.form.createrName = userName;
        // 如果仓库ID不存在，尝试从明细中获取（从第一个明细的仓库信息获取）
        if (!this.form.warehouseId && this.stkIoBillEntryList.length > 0) {
          // 注意：结算明细可能来自多个仓库，这里取第一个明细的仓库ID
          // 实际业务中，一个结算单通常对应一个仓库
          const firstEntry = this.stkIoBillEntryList[0];
          // 如果明细中有仓库信息，可以在这里获取（暂时注释，因为当前数据结构可能不包含warehouseId）
        }
      }
      
      // 提交表单
      this.submitForm();
    },
    /** 搜索结算明细 */
    handleSearchSettlement() {
      // 验证日期范围
      if (!this.form.beginDate || !this.form.endDate) {
        this.$modal.msgError("请选择日期起止范围");
        return;
      }
      // 根据日期范围查询所有有结算明细的供应商
      const queryParams = {
        beginDate: this.form.beginDate,
        endDate: this.form.endDate
        // 不传 supplerId，查询所有供应商的明细
      };
      this.loading = true;
      getSettlementDetails(queryParams).then(response => {
        // 清空当前的明细列表
        this.stkIoBillEntryList = [];
        // 清空供应商选择
        this.selectedSupplierId = null;
        this.form.supplerId = null;
        
        if (response.data && response.data.length > 0) {
          // 处理返回的明细数据，按供应商分组
          const supplierMap = new Map();
          response.data.forEach(entry => {
            // 确保金额计算正确
            if (entry.qty && entry.unitPrice) {
              entry.amt = this.calcLineAmt(entry.qty, entry.unitPrice);
            }
            
            // 获取供应商ID（从material中获取supplierId）
            const supplierId = entry.material && entry.material.supplierId 
              ? entry.material.supplierId 
              : (entry.supplierId || null);
            
            if (supplierId) {
              if (!supplierMap.has(supplierId)) {
                supplierMap.set(supplierId, {
                  id: supplierId,
                  name: entry.material && entry.material.supplier && entry.material.supplier.name 
                    ? entry.material.supplier.name 
                    : '未知供应商',
                  entries: []
                });
              }
              supplierMap.get(supplierId).entries.push(entry);
            }
          });
          
          // 缓存所有明细数据
          this.allSettlementEntries = response.data;
          
          // 转换为供应商列表并计算总金额
          this.supplierList = Array.from(supplierMap.values()).map(supplier => {
            // 计算该供应商的总金额
            let totalAmount = 0;
            supplier.entries.forEach(entry => {
              // 确保金额计算正确
              let amount = 0;
              if (entry.amt) {
                amount = parseFloat(entry.amt) || 0;
              } else if (entry.qty && entry.unitPrice) {
                amount = (parseFloat(entry.qty) || 0) * (parseFloat(entry.unitPrice) || 0);
              }
              totalAmount += amount;
            });
            
            return {
              id: supplier.id,
              name: supplier.name,
              totalAmount: this.toMoneyStorage(totalAmount) // 保存计算好的总金额
            };
          });
          
          // 如果之前选择了供应商，尝试重新选中并加载明细
          if (this.selectedSupplierId) {
            this.loadSupplierSettlementDetails(this.selectedSupplierId, response.data);
          }
          
          this.loading = false;
          this.$modal.msgSuccess("查询成功，找到 " + this.supplierList.length + " 个供应商的结算明细");
        } else {
          this.supplierList = [];
          this.loading = false;
          this.$modal.msgInfo("未查询到符合条件的结算明细");
        }
        
        // 清除表格选择状态
        this.$nextTick(() => {
          const table = this.$refs.supplierTable;
          if (table) {
            table.clearSelection();
            table.setCurrentRow(null);
          }
        });
      }).catch(() => {
        this.loading = false;
        this.$modal.msgError("查询失败");
      });
    },
    /** 加载指定供应商的结算明细 */
    loadSupplierSettlementDetails(supplierId, allEntries) {
      if (!allEntries || allEntries.length === 0) {
        this.stkIoBillEntryList = [];
        return;
      }
      
      // 筛选出该供应商的明细
      this.stkIoBillEntryList = allEntries.filter(entry => {
        const entrySupplierId = entry.material && entry.material.supplierId 
          ? entry.material.supplierId 
          : (entry.supplierId || null);
        return entrySupplierId === supplierId;
      });
    },
    getStatDate(){
      let myDate = new Date();
      let month = myDate.getMonth() + 1;
      month = month < 10 ? "0" + month : month;
      let statDate = myDate.getFullYear().toString() + "-"  + month + "-" + "01"; //月初
      return statDate;
    },
    getEndDate(){
      let myDate = new Date();
      let month = myDate.getMonth() + 1;
      month = month < 10 ? "0" + month : month;
      let dayEnd = new Date(myDate.getFullYear(), month, 0).getDate(); //获取当月一共有多少天
      let endDate = myDate.getFullYear().toString() + "-" + month  + "-" + dayEnd; //月末
      return endDate;
    },
    //当天日期
    getBillDate(){
      let now = new Date();
      let year = now.getFullYear();
      let month = now.getMonth() + 1;
      let day = now.getDate();
      return year + "-" + month + "-" + day;
    },
    // 获取当前日期（格式：yyyy-MM-dd）
    getCurrentDate(){
      let now = new Date();
      let year = now.getFullYear();
      let month = now.getMonth() + 1;
      month = month < 10 ? "0" + month : month;
      let day = now.getDate();
      day = day < 10 ? "0" + day : day;
      return year + "-" + month + "-" + day;
    },
    // 获取当前日期前5天的日期（格式：yyyy-MM-dd）
    getDateBefore5Days(){
      let now = new Date();
      let before5Days = new Date(now);
      before5Days.setDate(now.getDate() - 5);
      let year = before5Days.getFullYear();
      let month = before5Days.getMonth() + 1;
      month = month < 10 ? "0" + month : month;
      let day = before5Days.getDate();
      day = day < 10 ? "0" + day : day;
      return year + "-" + month + "-" + day;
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
        billNo: null,
        refBillNo: null,
        supplerId: null,
        billDate: null,
        warehouseId: null,
        departmentId: null,
        billStatus: null,
        userId: null,
        billType: null,
        delFlag: null,
        createBy: null,
        createTime: null,
        updateBy: null,
        updateTime: null,
        delPerson: null,
        telephone: null,
        totalAmount: null,
        invoiceAmount: null,
        invoiceTime: null,
        proPerson: null,
        remark: null,
        auditBy: null,
        createrName:null,
        auditPersonName:null,
        auditDate:null,
        beginDate: this.getDateBefore5Days(),
        endDate: this.getCurrentDate()
      };
      this.stkIoBillEntryList = [];
      this.selectedSupplierId = null;
      // 清除供应商表格的选择状态
      this.$nextTick(() => {
        const table = this.$refs.supplierTable;
        if (table) {
          table.clearSelection();
          table.setCurrentRow(null);
        }
      });
      this.resetForm("form");
    },
    //数量改变事件
    qtyChange(row){
      let totalAmt = 0;
      if(row.qty && row.unitPrice){
        totalAmt = row.qty * row.unitPrice;
      }else{
        totalAmt = 0;
      }
      row.amt = this.toMoneyStorage(totalAmt);
    },
    //价格改变事件
    priceChange(row){
      let totalAmt = 0;
      if(row.qty && row.unitPrice){
        totalAmt = row.qty * row.unitPrice;
      }else{
        totalAmt = 0;
      }
      row.amt = this.toMoneyStorage(totalAmt);
    },
    /** 搜索按钮操作 */
    handleQuery() {
      this.queryParams.pageNum = 1;
      this.getList();
    },
    /** 重置按钮操作 */
    resetQuery() {
      this.resetForm("queryForm");
      this.queryParams.beginDate = this.getStatDate();
      this.queryParams.endDate = this.getEndDate();
      this.handleQuery();
    },
    // 多选框选中数据
    handleSelectionChange(selection) {
      this.ids = selection.map(item => item.id)
      this.single = selection.length!==1
      this.multiple = !selection.length
    },
    showViewDialog() {
      if (!this.viewDialogMounted) {
        this.viewDialogMounted = true;
        this.$nextTick(() => {
          requestAnimationFrame(() => {
            this.viewOpen = true;
          });
        });
        return;
      }
      this.viewOpen = true;
    },
    /** 查看按钮操作 */
    handleView(row){
      const id = row.id
      getSettlement(id).then(response => {
        this.viewForm = response.data;
        this.viewStkIoBillEntryList = response.data.stkIoBillEntryList || [];
        this.showViewDialog();
      });
    },
    /** 取消查看弹窗 */
    cancelView() {
      this.viewOpen = false;
      this.$nextTick(() => {
        requestAnimationFrame(() => {
          this.viewForm = {};
          this.viewStkIoBillEntryList = [];
        });
      });
    },
    /** 查看弹窗汇总方法 */
    getViewSummaries(param) {
      const { columns, data } = param;
      const sums = [];
      columns.forEach((column, index) => {
        if (index === 0) {
          sums[index] = '合计';
          return;
        }
        const values = data.map(item => Number(item[column.property]));
        if(index === 5 || index === 6 || index === 7){
          if (!values.every(value => isNaN(value))) {
            sums[index] = values.reduce((prev, curr) => {
              const value = Number(curr);
              if (!isNaN(value)) {
                return prev + curr;
              } else {
                return prev;
              }
            }, 0);
            sums[index] = this.formatSumByProp(sums[index], column.property);
          }
        }
      });
      return sums;
    },
    /** 新增按钮操作 */
    handleAdd() {
      this.reset();
      this.showEditDialog();
      this.form.billStatus = '1';
      this.form.billType = '501';
      //操作人
      var userName = this.$store.state.user.name;
      var userId = this.$store.state.user.userId;
      this.form.createBy = userId;
      this.form.createrName = userName;
      // 制单日期由后端自动设置为保存时间，无需前端设置
      this.title = "添加结算";
      this.action = true;
      // 加载供应商列表
      this.getSupplierList();
    },
    /** 获取供应商列表 */
    getSupplierList() {
      this.supplierLoading = true;
      listSupplierAll().then(response => {
        this.supplierList = response || [];
        this.supplierLoading = false;
      }).catch(() => {
        this.supplierList = [];
        this.supplierLoading = false;
      });
    },
    /** 供应商选择变更（行点击） */
    handleSupplierChange(row) {
      if (row) {
        this.selectedSupplierId = row.id;
        this.form.supplerId = row.id;
        // 同步 checkbox 选择状态
        this.$nextTick(() => {
          const table = this.$refs.supplierTable;
          if (table) {
            table.clearSelection();
            table.toggleRowSelection(row, true);
          }
        });
        // 加载该供应商的结算明细
        this.loadSupplierSettlementDetailsFromCache();
      } else {
        this.selectedSupplierId = null;
        this.form.supplerId = null;
        this.stkIoBillEntryList = [];
      }
    },
    /** 供应商复选框选择变更 */
    handleSupplierSelectionChange(selection) {
      // 只允许选择一个供应商
      if (selection.length > 1) {
        // 保留最后一个选择，清除其他选择
        const table = this.$refs.supplierTable;
        const lastSelected = selection[selection.length - 1];
        table.clearSelection();
        table.toggleRowSelection(lastSelected, true);
        this.selectedSupplierId = lastSelected.id;
        this.form.supplerId = lastSelected.id;
        // 加载该供应商的结算明细
        this.loadSupplierSettlementDetailsFromCache();
      } else if (selection.length === 1) {
        // 选择了一个供应商
        this.selectedSupplierId = selection[0].id;
        this.form.supplerId = selection[0].id;
        // 加载该供应商的结算明细
        this.loadSupplierSettlementDetailsFromCache();
      } else {
        // 取消了选择
        this.selectedSupplierId = null;
        this.form.supplerId = null;
        this.stkIoBillEntryList = [];
      }
    },
    /** 从缓存中加载供应商结算明细 */
    loadSupplierSettlementDetailsFromCache() {
      if (!this.selectedSupplierId || !this.allSettlementEntries || this.allSettlementEntries.length === 0) {
        // 如果没有缓存，重新查询
        this.handleSearchSettlementDetailForSupplier();
        return;
      }
      
      // 从缓存中筛选
      this.loadSupplierSettlementDetails(this.selectedSupplierId, this.allSettlementEntries);
    },
    /** 查询指定供应商的结算明细 */
    handleSearchSettlementDetailForSupplier() {
      if (!this.selectedSupplierId) {
        return;
      }
      if (!this.form.beginDate || !this.form.endDate) {
        this.$modal.msgError("请选择日期起止范围");
        return;
      }
      
      const queryParams = {
        supplerId: this.selectedSupplierId,
        beginDate: this.form.beginDate,
        endDate: this.form.endDate
      };
      
      this.loading = true;
      getSettlementDetails(queryParams).then(response => {
        this.stkIoBillEntryList = [];
        if (response.data && response.data.length > 0) {
          response.data.forEach(entry => {
            if (entry.qty && entry.unitPrice) {
              entry.amt = this.calcLineAmt(entry.qty, entry.unitPrice);
            }
            this.stkIoBillEntryList.push(entry);
          });
        }
        this.loading = false;
      }).catch(() => {
        this.loading = false;
        this.$modal.msgError("查询失败");
      });
    },
    /** 计算供应商总金额 */
    getSupplierTotalAmount(supplierId) {
      if (!supplierId) {
        return '0.00';
      }
      // 优先从缓存的所有明细数据中计算
      const entriesToCalculate = this.allSettlementEntries && this.allSettlementEntries.length > 0 
        ? this.allSettlementEntries 
        : this.stkIoBillEntryList;
      
      if (!entriesToCalculate || entriesToCalculate.length === 0) {
        return '0.00';
      }
      
      let total = 0;
      entriesToCalculate.forEach(item => {
        // 通过material对象获取供应商ID
        const material = item.material || {};
        const materialSupplierId = material.supplierId || (material.supplier && material.supplier.id) || null;
        // 如果产品的供应商ID匹配，累加金额
        if (materialSupplierId == supplierId) {
          // 计算金额：如果有amt就直接使用，否则用qty * unitPrice计算
          let amount = 0;
          if (item.amt) {
            amount = parseFloat(item.amt) || 0;
          } else if (item.qty && item.unitPrice) {
            amount = (parseFloat(item.qty) || 0) * (parseFloat(item.unitPrice) || 0);
          }
          total += amount;
        }
      });
      return this.formatAmount(total);
    },
    /** 获取结算类型名称 */
    getSettlementTypeName(type) {
      if (!type) {
        return '';
      }
      const typeMap = {
        '1': '入库结算',
        '2': '出库结算',
        '3': '消耗结算'
      };
      return typeMap[type] || type;
    },
    /** 修改按钮操作 */
    handleUpdate(row) {
      this.reset();
      const id = row.id || this.ids
      getSettlement(id).then(response => {
        this.form = response.data;
        this.form.billStatus = '1';
        this.form.billType = '501';
        this.stkIoBillEntryList = response.data.stkIoBillEntryList;
        this.showEditDialog();
        this.title = "修改结算";
        this.action = true;
        // 加载供应商列表
        this.getSupplierList();
        // 设置选中的供应商
        if (this.form.supplerId) {
          this.selectedSupplierId = this.form.supplerId;
        }
      });
    },
    /** 提交按钮 */
    submitForm() {
      this.$refs["form"].validate(valid => {
        if (valid) {
          if (!assertBillHasEntries(this.stkIoBillEntryList, this, '请至少添加一条结算明细')) {
            return;
          }
          // 新增数量非空校验
          const hasEmptyQty = this.stkIoBillEntryList.some(item =>
            !item.qty || String(item.qty).trim() === ''
          );

          if (hasEmptyQty) {
            this.$modal.msgError("结算明细数量不能为空");
            return;
          }

          this.form.stkIoBillEntryList = this.stkIoBillEntryList;
          var totalAmt = 0;
          this.stkIoBillEntryList.forEach(item => {
            if(item.amt){
              totalAmt += parseFloat(item.amt);
            }
          });
          this.form.totalAmount = this.toMoneyStorage(totalAmt);
          
          // 确保供应商ID已设置
          if (!this.form.supplerId) {
            this.form.supplerId = this.selectedSupplierId;
          }
          
          // 确保结算单状态和类型已设置
          if (!this.form.billStatus) {
            this.form.billStatus = '1'; // 未审核
          }
          if (!this.form.billType) {
            this.form.billType = '501'; // 结算单
          }
          
          if (this.form.id != null) {
            updateSettlement(this.form).then(response => {
              this.$modal.msgSuccess("修改成功");
              this.open = false;
              this.getList();
              // 生成结算单成功后，清空当前选择的明细
              this.stkIoBillEntryList = [];
              this.selectedSupplierId = null;
              this.form.supplerId = null;
            });
          } else {
            addSettlement(this.form).then(response => {
              this.$modal.msgSuccess("生成结算单成功");
              this.open = false;
              this.getList();
              // 生成结算单成功后，清空当前选择的明细，以便下次操作
              this.stkIoBillEntryList = [];
              this.selectedSupplierId = null;
              this.form.supplerId = null;
              // 清空供应商表格选择状态
              this.$nextTick(() => {
                const table = this.$refs.supplierTable;
                if (table) {
                  table.clearSelection();
                  table.setCurrentRow(null);
                }
              });
            });
          }
        }
      });
    },
    /** 删除按钮操作 */
    handleDelete(row) {
      const ids = row.id || this.ids;
      this.$modal.confirm('是否确认删除结算编号为"' + ids + '"的数据项？').then(function() {
        return delSettlement(ids);
      }).then(() => {
        this.getList();
        this.$modal.msgSuccess("删除成功");
      }).catch(() => {});
    },
    /** 结算明细序号 */
    rowStkIoBillEntryIndex({ row, rowIndex }) {
      row.index = (this.queryParams.pageNum - 1) * this.queryParams.pageSize + rowIndex + 1;
    },
    rowViewStkIoBillEntryIndex({ row, rowIndex }) {
      row.index = rowIndex + 1;
    },
    warehouseListIndex({ row, rowIndex }) {
      row.index = (this.queryParams.pageNum - 1) * this.queryParams.pageSize + rowIndex + 1;
    },
    /** 结算明细添加按钮操作 */
    handleAddStkIoBillEntry() {
      let obj = {};
      obj.materialId = "";
      obj.qty = "";
      obj.unitPrice = "";
      obj.amt = "";
      obj.batchNo = "";
      obj.remark = "";

      this.stkIoBillEntryList.push(obj);
    },
    /** 结算明细删除按钮操作 */
    handleDeleteStkIoBillEntry() {
      if (this.checkedStkIoBillEntry.length == 0) {
        this.$modal.msgError("请先选择要删除的结算明细数据");
      } else {
        const stkIoBillEntryList = this.stkIoBillEntryList;
        const checkedStkIoBillEntry = this.checkedStkIoBillEntry;
        this.stkIoBillEntryList = stkIoBillEntryList.filter(function(item) {
          return checkedStkIoBillEntry.indexOf(item.index) == -1
        });
      }
    },
    /** 复选框选中数据 */
    handleStkIoBillEntrySelectionChange(selection) {
      this.checkedStkIoBillEntry = selection.map(item => item.index)
    },
    /** 导出按钮操作 */
    handleExport() {
      const params = { ...this.queryParams };
      this.download('settlement/settlement/export', params, `settlement_${new Date().getTime()}.xlsx`)
    },
  }
};
</script>

<style scoped>
/* 内部弹窗样式 - 占满整个遮罩层 */
::v-deep .local-modal-mask{
  position: absolute;
  left: 0;
  top: 0;
  right: 0;
  bottom: 0;
  background: rgba(0,0,0,0.3);
  z-index: 1000;
  display: flex;
  align-items: stretch;
  justify-content: stretch;
}

::v-deep .local-modal-content{
  background: #fff;
  width: 100%;
  height: 100%;
  min-height: 95vh;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

::v-deep .modal-header{
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 20px;
  border-bottom: 1px solid #EBEEF5;
  background: #F5F7FA;
  min-height: 48px;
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

::v-deep .modal-footer{
  padding: 16px 24px;
  text-align: right;
  border-top: 1px solid #EBEEF5;
  background: #F5F7FA;
  margin-top: 10px;
}

::v-deep .modal-footer .el-button{
  margin-left: 12px;
}

::v-deep .local-modal-content .el-form{
  flex: 1;
  overflow: visible;
  padding: 24px;
  background: #fff;
  box-shadow: none;
  margin-bottom: 0;
  display: flex;
  flex-direction: column;
}

/* 弹窗内表单紧凑布局 */
::v-deep .local-modal-content .modal-form-compact .el-row{
  margin-bottom: 10px;
}

::v-deep .local-modal-content .modal-form-compact .el-form-item{
  margin-bottom: 0;
}

::v-deep .local-modal-content .modal-form-compact .el-input,
::v-deep .local-modal-content .modal-form-compact .el-select,
::v-deep .local-modal-content .modal-form-compact .el-date-picker{
  width: 140px;
  max-width: 140px;
}

/* 缩小所有输入框高度 */
::v-deep .local-modal-content .modal-form-compact .el-input__inner{
  height: 28px !important;
  line-height: 28px !important;
  font-size: 13px !important;
}

::v-deep .local-modal-content .modal-form-compact .el-input__icon{
  line-height: 28px !important;
}

::v-deep .local-modal-content .modal-form-compact .el-select .el-input__inner{
  height: 28px !important;
  line-height: 28px !important;
}

::v-deep .local-modal-content .modal-form-compact image.png.el-date-editor.el-input{
  height: 28px !important;
}

::v-deep .local-modal-content .modal-form-compact .el-date-editor .el-input__inner{
  height: 28px !important;
  line-height: 28px !important;
}

::v-deep .local-modal-content .modal-form-compact .el-form-item{
  margin-bottom: 0;
}

::v-deep .local-modal-content .modal-form-compact .el-form-item__content{
  margin-left: 0 !important;
  line-height: 28px;
}

::v-deep .local-modal-content .modal-form-compact .el-form-item__label{
  text-align: left;
  padding-right: 6px;
  line-height: 28px;
  height: 28px;
  font-size: 13px;
}

/* 弹窗内表格样式 - 高度调到确定按钮上面一点 */
::v-deep .local-modal-content .table-wrapper{
  flex: 1;
  overflow: hidden;
  margin-top: 10px;
}

::v-deep .local-modal-content .el-table{
  height: 48vh;
  max-height: 48vh;
}

::v-deep .local-modal-content .el-table__body-wrapper{
  max-height: calc(48vh - 48px);
  overflow-y: auto;
}

/* 加粗滚动条 - 覆盖所有表格滚动条 */
::v-deep .local-modal-content .el-table__body-wrapper::-webkit-scrollbar,
::v-deep .local-modal-content .el-table::-webkit-scrollbar,
::v-deep .local-modal-content .table-wrapper::-webkit-scrollbar{
  width: 10px !important;
}

::v-deep .local-modal-content .el-table__body-wrapper::-webkit-scrollbar-track,
::v-deep .local-modal-content .el-table::-webkit-scrollbar-track,
::v-deep .local-modal-content .table-wrapper::-webkit-scrollbar-track{
  background: #f1f1f1 !important;
  border-radius: 5px !important;
}

::v-deep .local-modal-content .el-table__body-wrapper::-webkit-scrollbar-thumb,
::v-deep .local-modal-content .el-table::-webkit-scrollbar-thumb,
::v-deep .local-modal-content .table-wrapper::-webkit-scrollbar-thumb{
  background: #c1c1c1 !important;
  border-radius: 5px !important;
}

::v-deep .local-modal-content .el-table__body-wrapper::-webkit-scrollbar-thumb:hover,
::v-deep .local-modal-content .el-table::-webkit-scrollbar-thumb:hover,
::v-deep .local-modal-content .table-wrapper::-webkit-scrollbar-thumb:hover{
  background: #a8a8a8 !important;
}

/* 针对Element UI表格滚动条的通用样式 */
::v-deep .local-modal-content .el-table .el-scrollbar__bar{
  opacity: 1 !important;
}

::v-deep .local-modal-content .el-table .el-scrollbar__thumb{
  background-color: #c1c1c1 !important;
  border-radius: 5px !important;
  min-height: 10px !important;
}

::v-deep .local-modal-content .el-table .el-scrollbar__thumb:hover{
  background-color: #a8a8a8 !important;
}

/* 全局滚动条样式 - 确保表格滚动条更粗 */
::v-deep .local-modal-content *::-webkit-scrollbar,
::v-deep .local-modal-mask *::-webkit-scrollbar,
.app-container *::-webkit-scrollbar {
  width: 10px !important;
  height: 10px !important;
}

::v-deep .local-modal-content *::-webkit-scrollbar-track,
::v-deep .local-modal-mask *::-webkit-scrollbar-track,
.app-container *::-webkit-scrollbar-track {
  background: #f1f1f1 !important;
  border-radius: 5px !important;
}

::v-deep .local-modal-content *::-webkit-scrollbar-thumb,
::v-deep .local-modal-mask *::-webkit-scrollbar-thumb,
.app-container *::-webkit-scrollbar-thumb {
  background: #c1c1c1 !important;
  border-radius: 5px !important;
}

::v-deep .local-modal-content *::-webkit-scrollbar-thumb:hover,
::v-deep .local-modal-mask *::-webkit-scrollbar-thumb:hover,
.app-container *::-webkit-scrollbar-thumb:hover {
  background: #a8a8a8 !important;
}

/* 针对弹窗内所有表格的滚动条 */
::v-deep .local-modal-content .el-table .el-scrollbar__wrap::-webkit-scrollbar,
::v-deep .local-modal-content .el-table__body-wrapper::-webkit-scrollbar,
::v-deep .local-modal-content .el-table .el-table__body-wrapper::-webkit-scrollbar{
  width: 10px !important;
}

::v-deep .local-modal-content .el-table .el-scrollbar__wrap::-webkit-scrollbar-thumb,
::v-deep .local-modal-content .el-table__body-wrapper::-webkit-scrollbar-thumb,
::v-deep .local-modal-content .el-table .el-table__body-wrapper::-webkit-scrollbar-thumb{
  background: #c1c1c1 !important;
  border-radius: 5px !important;
  min-width: 12px !important;
}

::v-deep .local-modal-content .el-table .el-scrollbar__wrap::-webkit-scrollbar-track,
::v-deep .local-modal-content .el-table__body-wrapper::-webkit-scrollbar-track,
::v-deep .local-modal-content .el-table .el-table__body-wrapper::-webkit-scrollbar-track{
  background: #f1f1f1 !important;
  border-radius: 5px !important;
}

/* 弹窗动画效果 */
.modal-fade-enter-active, .modal-fade-leave-active {
  transition: opacity 0.3s ease;
}

.modal-fade-enter, .modal-fade-leave-to {
  opacity: 0;
}

.modal-zoom-enter-active, .modal-zoom-leave-active {
  transition: all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1);
  transform-origin: center center;
}

.modal-zoom-enter {
  opacity: 0;
  transform: scale(0.3) translateY(-50px);
}

.modal-zoom-leave-to {
  opacity: 0;
  transform: scale(0.8);
}

/* 确保页面容器有相对定位，以便内部弹窗正确定位 */
.app-container {
  position: relative;
}

/* 覆盖弹窗组件的高度 - 调高添加弹窗中的弹窗高度 */
::v-deep .local-modal-content {
  min-height: 95vh !important;
}

::v-deep .purchase-modal-content {
  min-height: 95vh !important;
}

/* 弹窗内所有表格的滚动条加粗 - 统一使用和主弹窗相同的宽度 */
::v-deep .local-modal-content .el-table .el-scrollbar__wrap::-webkit-scrollbar,
::v-deep .local-modal-content .el-table__body-wrapper::-webkit-scrollbar,
::v-deep .purchase-modal-content .el-table .el-scrollbar__wrap::-webkit-scrollbar,
::v-deep .purchase-modal-content .el-table__body-wrapper::-webkit-scrollbar {
  width: 10px !important;
  height: 10px !important;
}

::v-deep .local-modal-content .el-table .el-scrollbar__wrap::-webkit-scrollbar-thumb,
::v-deep .local-modal-content .el-table__body-wrapper::-webkit-scrollbar-thumb,
::v-deep .purchase-modal-content .el-table .el-scrollbar__wrap::-webkit-scrollbar-thumb,
::v-deep .purchase-modal-content .el-table__body-wrapper::-webkit-scrollbar-thumb {
  background: #c1c1c1 !important;
  border-radius: 5px !important;
  min-width: 10px !important;
  min-height: 10px !important;
}

::v-deep .local-modal-content .el-table .el-scrollbar__wrap::-webkit-scrollbar-track,
::v-deep .local-modal-content .el-table__body-wrapper::-webkit-scrollbar-track,
::v-deep .purchase-modal-content .el-table .el-scrollbar__wrap::-webkit-scrollbar-track,
::v-deep .purchase-modal-content .el-table__body-wrapper::-webkit-scrollbar-track {
  background: #f1f1f1 !important;
  border-radius: 5px !important;
}

::v-deep .local-modal-content .el-table .el-scrollbar__wrap::-webkit-scrollbar-thumb:hover,
::v-deep .local-modal-content .el-table__body-wrapper::-webkit-scrollbar-thumb:hover,
::v-deep .purchase-modal-content .el-table .el-scrollbar__wrap::-webkit-scrollbar-thumb:hover,
::v-deep .purchase-modal-content .el-table__body-wrapper::-webkit-scrollbar-thumb:hover {
  background: #a8a8a8 !important;
}
</style>
